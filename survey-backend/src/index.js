require("dotenv").config();

const app = require("./app");
const config = require("./config");
const prisma = require("./db");
const cache = require("./cache/redis-cache");
const { startDeadlineWatcher } = require("./services/deadlines");

const server = app.listen(config.port, () => {
  console.log(`Survey API listening on http://localhost:${config.port}`);
});

cache.connect().then((connected) => {
  console.log(connected ? "Redis cache connected" : "Redis cache unavailable; continuing without cache");
});

startDeadlineWatcher();

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await cache.disconnect();
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
