import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { rename, rm, writeFile } from 'node:fs/promises';

export const defaults = Object.freeze({
  limit: 12,
  initial: 6,
  successEvery: 6,
  cooldownSeconds: 30,
  transportWindowSeconds: 60,
});

const keys = Object.keys(defaults);
function parsePolicy(value) {
  if (!value || Object.keys(value).length !== keys.length ||
      keys.some(key => !Number.isSafeInteger(value[key]) || value[key] < 1) ||
      !Number.isSafeInteger(value.cooldownSeconds * 1000) ||
      !Number.isSafeInteger(value.transportWindowSeconds * 1000)) {
    throw new Error('各项参数须为有效的正整数');
  }
  return Object.fromEntries(keys.map(key => [key, value[key]]));
}

function parseOverride(value) {
  if (value?.mode === 'custom') return { mode: value.mode, policy: parsePolicy(value.policy) };
  if (value?.mode === 'off') return { mode: value.mode };
  throw new Error('并发控制方式无效');
}

function readSettings(path) {
  let raw;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return { defaults, providers: new Map() };
    throw error;
  }
  if (raw?.version !== 1 || !raw.providers || typeof raw.providers !== 'object' || Array.isArray(raw.providers)) {
    throw new Error('模型请求并发配置格式无效');
  }
  return {
    defaults: parsePolicy(raw.defaults),
    providers: new Map(Object.entries(raw.providers).map(([id, value]) => [id, parseOverride(value)])),
  };
}

async function persist(path, state) {
  const temporary = path + '.' + randomUUID() + '.tmp';
  const document = { version: 1, defaults: state.defaults, providers: Object.fromEntries(state.providers) };
  try {
    await writeFile(temporary, JSON.stringify(document, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true }).catch(() => {});
  }
}

export class Settings {
  #state;
  #writes = Promise.resolve();

  constructor(path) {
    this.path = path;
    this.#state = readSettings(path);
  }

  get defaultPolicy() {
    return this.#state.defaults;
  }

  provider(id) {
    const entry = this.#state.providers.get(id);
    return { mode: entry?.mode ?? 'inherit', policy: entry?.policy ?? this.defaultPolicy };
  }

  save(change, applied) {
    const write = this.#writes.then(async () => {
      const next = { defaults: this.defaultPolicy, providers: new Map(this.#state.providers) };
      if (change?.id === null) {
        next.defaults = parsePolicy(change.policy);
      } else if (typeof change?.id === 'string' && change.id) {
        if (change.mode === 'inherit') next.providers.delete(change.id);
        else next.providers.set(change.id, parseOverride(change));
      } else {
        throw new Error('请选择 Provider');
      }
      try {
        await persist(this.path, next);
      } catch (error) {
        throw new Error('无法保存并发设置', { cause: error });
      }
      this.#state = next;
      applied();
    });
    this.#writes = write.catch(() => {});
    return write;
  }
}
