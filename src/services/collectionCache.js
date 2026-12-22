// Share in-flight reads between mounted sections. Only used for the public catalogue.
export function createCollectionCache(load, ttl = 30000, now = Date.now) {
  const cache = new Map();
  function read(name) {
    const prev = cache.get(name);
    if (prev && prev.expires > now()) return prev.value;
    const entry = { expires: Infinity };
    entry.value = Promise.resolve().then(() => load(name)).then(rows => {
      entry.expires = now() + ttl;
      return rows;
    }, error => {
      if (cache.get(name) === entry) cache.delete(name);
      throw error;
    });
    cache.set(name, entry);
    return entry.value;
  }
  return { read, invalidate: name => name ? cache.delete(name) : cache.clear() };
}
