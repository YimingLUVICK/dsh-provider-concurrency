import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { apply } from '../src/host.mjs';
import { classify } from '../src/feedback.mjs';
import { RequestQueue } from '../src/queue.mjs';
import { defaults, Settings } from '../src/settings.mjs';

const success = { kind: 'success' };
const neutral = { kind: 'neutral' };
const transport = { kind: 'transport' };

function manualClock() {
  let time = 0;
  let alarm;
  return {
    now: () => time,
    wake(delay, callback) {
      alarm = { time: time + delay, callback };
      return () => { alarm = undefined; };
    },
    forward(delay) {
      time += delay;
      if (alarm?.time <= time) alarm.callback();
    },
  };
}

test('structured and pi-ai overloads reduce concurrency while unrelated server and quota errors do not', () => {
  assert.equal(classify('error', { code: 'SERVER', message: '503 Service unavailable' }).kind, 'congestion');
  assert.equal(classify('error', { code: 'SERVER', message: 'Provider returned overloaded_error' }).kind, 'congestion');
  assert.equal(classify('error', { code: 'SERVER', message: '500 Internal failure' }).kind, 'neutral');
  assert.equal(classify('error', { code: 'QUOTA', status: 429 }).kind, 'neutral');
  assert.deepEqual(classify('error', { code: 'RATE_LIMIT', providerRetryAfterMs: 1250 }),
    { kind: 'congestion', retryAfter: 1250 });
});

test('FIFO, queued cancellation and live reductions preserve active requests', async () => {
  const policy = { ...defaults, initial: 3 };
  const queue = new RequestQueue(policy);
  const active = await Promise.all(Array.from({ length: 3 }, () => queue.acquire()));
  const cancel = new AbortController();
  const dropped = assert.rejects(queue.acquire(cancel.signal), { name: 'AbortError' });
  const admitted = [];
  const waiting = [4, 5].map(id => queue.acquire().then(release => { admitted.push(id); return release; }));
  cancel.abort();
  await dropped;

  queue.configure({ ...policy, limit: 2 });
  active[0](neutral);
  assert.equal(queue.snapshot().waiting, 2);
  active[1](neutral);
  const fourth = await waiting[0];
  assert.deepEqual(admitted, [4]);
  active[2](neutral);
  const fifth = await waiting[1];
  assert.deepEqual(admitted, [4, 5]);
  fourth(neutral);
  fourth(neutral);
  fifth(neutral);
  assert.deepEqual(queue.snapshot(), { current: 2, active: 0, waiting: 0, coolingMs: 0 });
});

test('warmup, cooldown, and failure patterns use the effective policy', async () => {
  const clock = manualClock();
  const q = new RequestQueue({ ...defaults, initial: 2, successEvery: 2 }, clock);
  (await q.acquire())(success);
  (await q.acquire())(neutral);
  (await q.acquire())(success);
  assert.equal(q.snapshot().current, 2);
  (await q.acquire())(success);
  assert.equal(q.snapshot().current, 3);
  (await q.acquire())(transport, 'A');
  clock.forward(15_000);
  (await q.acquire())(transport, 'A');
  assert.equal(q.snapshot().coolingMs, 0);
  (await q.acquire())(transport, 'B');
  assert.equal(q.snapshot().current, 1);
  assert.equal(q.snapshot().coolingMs, 30_000);
  const pending = q.acquire();
  clock.forward(29_999);
  assert.equal(q.snapshot().waiting, 1);
  clock.forward(1);
  (await pending)({ kind: 'congestion', retryAfter: 1234 });
  assert.equal(q.snapshot().coolingMs, 1234);

  const other = new RequestQueue(defaults, clock);
  assert.equal(other.snapshot().current, 6);
  assert.equal(other.snapshot().coolingMs, 0);
});

test('disabling drains in order and re-enabling counts remaining active streams', async () => {
  const policy = { ...defaults, initial: 1 };
  const q = new RequestQueue(policy);
  const first = await q.acquire();
  const queued = q.acquire();
  q.configure(null);
  const second = await queued;
  q.configure(policy);
  const third = q.acquire();
  first({ kind: 'congestion', retryAfter: 500 });
  assert.equal(q.snapshot().waiting, 1);
  second(neutral);
  (await third)(neutral);
  assert.equal(q.snapshot().coolingMs, 0);
});

test('saves serialize and provider IDs remain stored across restarts', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'pc-settings-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const path = join(folder, 'concurrency.json');
  const settings = new Settings(path);
  const applied = [];
  await Promise.all([
    settings.save({ id: null, policy: { ...defaults, limit: 8 } }, () => applied.push('defaults')),
    settings.save({ id: 'p', mode: 'custom', policy: { ...defaults, limit: 2 } }, () => applied.push('p')),
    settings.save({ id: '__proto__', mode: 'off' }, () => applied.push('__proto__')),
  ]);
  assert.deepEqual(applied, ['defaults', 'p', '__proto__']);
  const restarted = new Settings(path);
  assert.equal(restarted.provider('new').policy.limit, 8);
  assert.equal(restarted.provider('p').policy.limit, 2);
  assert.equal(restarted.provider('__proto__').mode, 'off');
  const before = await readFile(path, 'utf8');
  await assert.rejects(settings.save({ id: null, policy: { ...defaults, limit: 0 } }), /正整数/);
  assert.equal(await readFile(path, 'utf8'), before);
});

test('host waterfall holds permits through the stream, shares by provider, and keeps other providers independent', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'pc-host-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const disposers = [];
  let hook;
  let fetch;
  const providers = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  apply({
    llm: { listProviders: () => providers },
    profileContext: { dir: folder },
    effect(start) { disposers.unshift(start()); },
    on(name, callback) { assert.equal(name, 'llm/stream'); hook = callback; return () => {}; },
    connection: { fetch: { register(route) { fetch = route.fetch; return () => {}; } } },
  });
  const url = 'http://localhost/api/provider-concurrency/settings';
  const save = change => fetch(new Request(url, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(change) }));
  const read = async id => (await (await fetch(new Request(url))).json()).providers.find(item => item.id === id);
  assert.equal((await save({ id: null, policy: { ...defaults, limit: 1 } })).status, 200);
  assert.equal((await save({ id: 'b', mode: 'custom', policy: { ...defaults, limit: 4 } })).status, 200);
  assert.equal((await save({ id: 'missing', mode: 'off' })).status, 404);

  const finish = { type: 'finish', reason: { kind: 'stop' } };
  const adapter = async function* () { yield { type: 'text-delta', text: 'text' }; yield finish; };
  const first = hook({ provider: 'a', model: 'one' }, adapter);
  const canceled = new AbortController();
  const useCancel = hook({ provider: 'a', model: 'two', signal: canceled.signal }, adapter);
  assert.equal((await first.next()).value.text, 'text');
  const pending = useCancel.next();
  assert.equal((await read('a')).runtime.waiting, 1);
  const secondProvider = hook({ provider: 'b', model: 'one' }, adapter);
  assert.equal((await secondProvider.next()).value.text, 'text');
  assert.equal((await read('b')).runtime.active, 1);
  canceled.abort();
  assert.equal((await pending).value.reason.kind, 'aborted');
  await useCancel.return();
  await first.return();
  await secondProvider.return();
  assert.equal((await read('a')).runtime.active, 0);
  assert.equal((await read('a')).runtime.waiting, 0);

  const congested = hook({ provider: 'b' }, async function* () {
    yield { type: 'finish', reason: { kind: 'error', failure: { code: 'RATE_LIMIT', status: 429, providerRetryAfterMs: 2000 } } };
  });
  for await (const _ of congested) {}
  assert.equal((await read('b')).runtime.current, 2);
  assert.ok((await read('b')).runtime.coolingMs > 0);
  assert.equal((await read('a')).runtime.coolingMs, 0);

  const queuedAtUnload = hook({ provider: 'b' }, adapter);
  const unblock = queuedAtUnload.next();
  assert.equal((await read('b')).runtime.waiting, 1);
  for (const dispose of disposers) dispose();
  assert.equal((await unblock).value.text, 'text');
  await queuedAtUnload.return();
});
