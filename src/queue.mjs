const wakeAfter = (delay, callback) => {
  const timer = setTimeout(callback, Math.min(Math.ceil(delay), 2_147_483_647));
  return () => clearTimeout(timer);
};

export class RequestQueue {
  #waiting = new Set();
  #active = 0;
  #current;
  #successes = 0;
  #cooldownUntil = 0;
  #lastFailure;
  #cancelWake;
  #generation = 0;

  constructor(policy, clock = { now: () => performance.now(), wake: wakeAfter }) {
    this.policy = policy;
    this.clock = clock;
    this.#current = policy && Math.min(policy.initial, policy.limit);
  }

  snapshot() {
    return {
      current: this.#current,
      active: this.#active,
      waiting: this.#waiting.size,
      coolingMs: Math.max(0, Math.ceil(this.#cooldownUntil - this.clock.now())),
    };
  }

  configure(policy) {
    if (policy === this.policy) return;
    if (!policy || !this.policy) {
      this.#generation++;
      this.#current = policy && Math.min(policy.initial, policy.limit);
      this.#successes = 0;
      this.#cooldownUntil = 0;
      this.#lastFailure = undefined;
    } else {
      this.#current = Math.min(this.#current, policy.limit);
      if (policy.successEvery !== this.policy.successEvery) this.#successes = 0;
    }
    this.policy = policy;
    this.#drain();
  }

  async acquire(signal) {
    signal?.throwIfAborted();
    return new Promise((resolve, reject) => {
      const cancel = () => {
        this.#waiting.delete(grant);
        reject(signal.reason);
        this.#drain();
      };
      const grant = () => {
        this.#waiting.delete(grant);
        signal?.removeEventListener('abort', cancel);
        this.#active++;
        const generation = this.#generation;
        let released = false;
        resolve((result, session) => {
          if (released) return;
          released = true;
          this.#active--;
          if (this.policy && generation === this.#generation) this.#record(result, session);
          this.#drain();
        });
      };
      this.#waiting.add(grant);
      signal?.addEventListener('abort', cancel, { once: true });
      this.#drain();
    });
  }

  #record(result, session) {
    const now = this.clock.now();
    const cooling = now < this.#cooldownUntil;
    if (result.kind === 'success') {
      if (!cooling && this.#current < this.policy.limit && ++this.#successes >= this.policy.successEvery) {
        this.#current++;
        this.#successes = 0;
      }
      return;
    }

    this.#successes = 0;
    if (result.kind === 'congestion') {
      if (!cooling) this.#cooldown(now, result.retryAfter ?? this.policy.cooldownSeconds * 1000);
      else if (result.retryAfter !== undefined) this.#cooldownUntil = Math.max(this.#cooldownUntil, now + result.retryAfter);
      return;
    }
    if (result.kind !== 'transport' || !session || cooling) return;
    const previous = this.#lastFailure;
    if (previous && previous.session !== session && now - previous.at <= this.policy.transportWindowSeconds * 1000) {
      this.#cooldown(now, this.policy.cooldownSeconds * 1000);
    } else {
      this.#lastFailure = { session, at: now };
    }
  }

  #cooldown(now, delay) {
    this.#current = Math.max(1, Math.floor(this.#current / 2));
    this.#cooldownUntil = now + delay;
    this.#lastFailure = undefined;
  }

  #drain() {
    if (this.#cancelWake) {
      this.#cancelWake();
      this.#cancelWake = undefined;
    }
    if (!this.#waiting.size) return;
    const delay = this.#cooldownUntil - this.clock.now();
    if (delay > 0) {
      this.#cancelWake = this.clock.wake(delay, () => this.#drain());
      return;
    }
    for (const grant of this.#waiting) {
      if (this.policy && this.#active >= this.#current) break;
      grant();
    }
  }
}
