const parseDuration = (value, fallback) => {
  const source = value || fallback;
  const match = /^(\d+)(s|m|h|d)$/i.exec(source);
  if (!match) {
    throw new Error(`Invalid duration: ${source}`);
  }

  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return Number(match[1]) * multipliers[match[2].toLowerCase()];
};

const isProduction = process.env.NODE_ENV === "production";

const secret = (name, developmentFallback) => {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) throw new Error(`${name} is required in production`);
  return developmentFallback;
};

const accessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || "30d";
const surveyAccessExpiresIn = process.env.SURVEY_ACCESS_EXPIRES_IN || "20m";

const positiveInt = (value, fallback, name) => {
  const parsed = Number(value ?? fallback);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
};

module.exports = {
  port: Number(process.env.PORT) || 3000,
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  compressionThreshold: positiveInt(
    process.env.COMPRESSION_THRESHOLD_BYTES,
    1024,
    "COMPRESSION_THRESHOLD_BYTES",
  ),
  cache: {
    enabled: process.env.CACHE_ENABLED !== "false",
    redisUrl: process.env.REDIS_URL || "redis://127.0.0.1:6379",
    keyPrefix: process.env.CACHE_KEY_PREFIX || "survey-service",
    catalogTtlSeconds: positiveInt(
      process.env.CACHE_CATALOG_TTL_SECONDS,
      30,
      "CACHE_CATALOG_TTL_SECONDS",
    ),
    surveyTtlSeconds: positiveInt(
      process.env.CACHE_SURVEY_TTL_SECONDS,
      60,
      "CACHE_SURVEY_TTL_SECONDS",
    ),
    resultsTtlSeconds: positiveInt(
      process.env.CACHE_RESULTS_TTL_SECONDS,
      15,
      "CACHE_RESULTS_TTL_SECONDS",
    ),
  },
  jwt: {
    accessSecret: secret("JWT_ACCESS_SECRET", "dev-access-secret-change-in-env"),
    refreshSecret: secret("JWT_REFRESH_SECRET", "dev-refresh-secret-change-in-env"),
    surveyAccessSecret: secret(
      "JWT_SURVEY_ACCESS_SECRET",
      "dev-survey-access-secret-change-in-env",
    ),
    accessExpiresIn,
    refreshExpiresIn,
    surveyAccessExpiresIn,
    accessExpiresMs: parseDuration(accessExpiresIn, "15m"),
    refreshExpiresMs: parseDuration(refreshExpiresIn, "30d"),
    surveyAccessExpiresMs: parseDuration(surveyAccessExpiresIn, "20m"),
  },
};

