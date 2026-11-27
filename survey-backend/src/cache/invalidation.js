const cache = require("./redis-cache");
const keys = require("./keys");

const invalidateCatalog = () => cache.deleteByPattern(keys.catalogPattern);

const invalidateSurveyDetails = (surveyId) =>
  cache.deleteByPattern(keys.surveyDetailPattern(surveyId));

const invalidateUserSurvey = (surveyId, userId) =>
  cache.del(keys.surveyDetail(surveyId, userId));

const invalidateSurvey = async (
  surveyId,
  { catalog = true, details = true, results = true } = {},
) => {
  const operations = [];
  if (catalog) operations.push(invalidateCatalog());
  if (details) operations.push(invalidateSurveyDetails(surveyId));
  if (results) operations.push(cache.del(keys.results(surveyId)));
  await Promise.all(operations);
};

module.exports = {
  invalidateCatalog,
  invalidateSurveyDetails,
  invalidateUserSurvey,
  invalidateSurvey,
};
