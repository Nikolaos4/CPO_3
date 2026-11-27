const crypto = require("crypto");

const digest = (value) =>
  crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 24);

module.exports = {
  catalog: (params) => `catalog:${digest(params)}`,
  catalogPattern: "catalog:*",
  surveyDetail: (surveyId, userId) => `survey:${surveyId}:user:${userId}`,
  surveyDetailPattern: (surveyId) => `survey:${surveyId}:user:*`,
  results: (surveyId) => `results:${surveyId}`,
};

