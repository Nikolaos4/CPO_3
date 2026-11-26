const Redis = require("ioredis");
const config = require("../config");

const client = new Redis(config.cache.redisUrl, {
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  connectTimeout: 1500,
  retryStrategy: null,
});

let connectPromise = null;
let lastErrorAt = 0;
let nextConnectAttemptAt = 0;

client.on("error", (error) => {
  const now = Date.now();
  if (now - lastErrorAt > 30_000) {
    console.warn(`Redis cache error: ${error.message}`);
    lastErrorAt = now;
  }
});

const fullKey = (key) => `${config.cache.keyPrefix}:${key}`;

const connect = async () => {
  if (!config.cache.enabled) return false;
  if (client.status === "ready") return true;
  if (connectPromise) return connectPromise;
  if (Date.now() < nextConnectAttemptAt) return false;

  connectPromise = (async () => {
    try {
      if (["wait", "end"].includes(client.status)) await client.connect();
      const connected = client.status === "ready";
      if (connected) nextConnectAttemptAt = 0;
      return connected;
    } catch (error) {
      nextConnectAttemptAt = Date.now() + 5_000;
      return false;
    } finally {
      connectPromise = null;
    }
  })();
  return connectPromise;
};

const run = async (operation, fallback) => {
  if (!(await connect())) return fallback;
  try {
    return await operation();
  } catch (error) {
    return fallback;
  }
};

const getJson = async (key) => {
  const raw = await run(() => client.get(fullKey(key)), null);
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    await del(key);
    return null;
  }
};

const setJson = (key, value, ttlSeconds) =>
  run(
    () => client.set(fullKey(key), JSON.stringify(value), "EX", ttlSeconds),
    null,
  );

const del = (...keys) => {
  if (!keys.length) return 0;
  return run(() => client.unlink(...keys.map(fullKey)), 0);
};

const deleteByPattern = async (pattern) =>
  run(async () => {
    let cursor = "0";
    let deleted = 0;
    const match = fullKey(pattern);
    do {
      const [nextCursor, keys] = await client.scan(
        cursor,
        "MATCH",
        match,
        "COUNT",
        100,
      );
      cursor = nextCursor;
      if (keys.length) deleted += await client.unlink(...keys);
    } while (cursor !== "0");
    return deleted;
  }, 0);

const health = async () => {
  if (!config.cache.enabled) return { status: "disabled", provider: "redis" };
  const pong = await run(() => client.ping(), null);
  return {
    status: pong === "PONG" ? "connected" : "unavailable",
    provider: "redis",
  };
};

const disconnect = async () => {
  if (["ready", "connecting", "connect"].includes(client.status)) {
    await client.quit().catch(() => client.disconnect());
  }
};

module.exports = {
  connect,
  getJson,
  setJson,
  del,
  deleteByPattern,
  health,
  disconnect,
};

