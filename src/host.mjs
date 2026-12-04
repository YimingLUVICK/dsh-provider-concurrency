import { join } from 'node:path';
import { classify } from './feedback.mjs';
import { RequestQueue } from './queue.mjs';
import { Settings } from './settings.mjs';

export const name = 'provider-concurrency';
export const inject = ['llm', 'profileContext', 'connection'];

const settingsPath = '/api/provider-concurrency/settings';
const json = (data, status = 200) => Response.json(data, {
  status, headers: { 'cache-control': 'no-store' },
});

const effective = ({ mode, policy }) => mode === 'off' ? null : policy;

export function apply(ctx) {
  const settings = new Settings(join(ctx.profileContext.dir, 'provider-concurrency.json'));
  const queues = new Map();
  let disposed = false;

  function queueFor(provider) {
    let queue = queues.get(provider);
    if (!queue) {
      queue = new RequestQueue(effective(settings.provider(provider)));
      queues.set(provider, queue);
    }
    return queue;
  }

  ctx.effect(() => {
    const unsubscribe = ctx.on('llm/stream', async function* (options, next) {
      let release;
      let reason;
      let failure;
      try {
        release = await queueFor(options.provider).acquire(options.signal);
        if (options.signal?.aborted) {
          yield { type: 'finish', reason: { kind: 'aborted', failure: { code: 'ABORTED', message: 'Request aborted' } } };
          return;
        }
        for await (const chunk of next()) {
          if (chunk.type === 'finish') {
            reason = chunk.reason.kind;
            failure = chunk.reason.failure;
          }
          yield chunk;
        }
      } catch (error) {
        if (!release && options.signal?.aborted) {
          yield { type: 'finish', reason: { kind: 'aborted', failure: { code: 'ABORTED', message: 'Request aborted' } } };
          return;
        }
        failure = error?.failure;
        reason = 'error';
        throw error;
      } finally {
        release?.(classify(options.signal?.aborted ? 'aborted' : reason, failure), options.sessionId);
      }
    }, { prepend: true });
    return () => {
      disposed = true;
      unsubscribe();
      for (const queue of queues.values()) queue.configure(null);
      queues.clear();
    };
  }, 'provider-concurrency: streams');

  function snapshot() {
    const providers = ctx.llm.listProviders().map(({ id, name }) => {
      const config = settings.provider(id);
      return {
        id, name, ...config,
        runtime: queues.get(id)?.snapshot() ?? {
          current: config.mode === 'off' ? null : Math.min(config.policy.initial, config.policy.limit),
          active: 0, waiting: 0, coolingMs: 0,
        },
      };
    });
    return { defaults: settings.defaultPolicy, providers };
  }

  ctx.effect(() => ctx.connection.fetch.register({
    path: settingsPath,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    async fetch(request) {
      if (request.method === 'GET') return json(snapshot());
      if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
        return json({ error: '设置请求格式无效' }, 415);
      }
      try {
        const change = await request.json();
        if (change?.id !== null && !ctx.llm.listProviders().some(provider => provider.id === change?.id)) {
          return json({ error: '找不到该 Provider' }, 404);
        }
        await settings.save(change, () => {
          if (disposed) return;
          for (const [id, queue] of queues) queue.configure(effective(settings.provider(id)));
        });
        return json(snapshot());
      } catch (error) {
        if (error.cause) ctx.logger(name).warn(error.cause);
        return json({ error: error instanceof SyntaxError ? '设置请求格式无效' : error.message }, error.cause ? 500 : 400);
      }
    },
  }), 'provider-concurrency: settings');
}
