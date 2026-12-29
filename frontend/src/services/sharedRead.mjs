// Share an in-flight public GET while keeping each caller's cancellation independent.
export function sharedRead(load, ttl = 0) {
  const pending = new Map();
  let cached;
  function read(key, signal) {
    if (signal?.aborted) return Promise.reject(signal.reason);
    if (cached?.key === key && cached.until > Date.now()) {
      return Promise.resolve(cached.value);
    }
    let job = pending.get(key);
    if (!job) {
      const controller = new AbortController();
      job = { controller, count: 0 };
      pending.set(key, job);
      job.promise = Promise.resolve().then(() => {
        controller.signal.throwIfAborted();
        return load(key, controller.signal);
      }).then(value => {
        if (ttl && pending.get(key) === job) {
          cached = { key, value, until: Date.now() + ttl };
        }
        return value;
      }).finally(() => {
        if (pending.get(key) === job) pending.delete(key);
      });
    }
    job.count++;
    return new Promise((resolve, reject) => {
      function cancel() {
        reject(signal.reason);
        if (--job.count === 0) {
          if (pending.get(key) === job) pending.delete(key);
          job.controller.abort();
        }
      }
      signal?.addEventListener("abort", cancel, { once: true });
      job.promise.then(resolve, reject).finally(() => signal?.removeEventListener("abort", cancel));
    });
  }
  read.clear = () => {
    cached = undefined;
    pending.clear();
  };
  return read;
}
