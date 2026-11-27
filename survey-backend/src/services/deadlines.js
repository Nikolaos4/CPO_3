const surveyRepository = require("../repositories/survey.repository");
const { invalidateSurvey, invalidateCatalog } = require("../cache/invalidation");

const closeExpiredSurveys = async (surveyId) => {
  const now = new Date();
  const expired = await surveyRepository.findExpiredIds(now, surveyId);
  const ids = expired.map((survey) => survey.survey_id);
  const result = await surveyRepository.closeExpiredIds(ids, now);
  if (result.count) {
    await Promise.all([
      invalidateCatalog(),
      ...ids.map((id) =>
        invalidateSurvey(id, { catalog: false, details: true, results: true }),
      ),
    ]);
  }
  return result;
};

const startDeadlineWatcher = () => {
  const timer = setInterval(() => {
    closeExpiredSurveys().catch((error) => {
      console.error("Failed to close expired surveys:", error);
    });
  }, 60 * 1000);
  timer.unref();
  return timer;
};

module.exports = { closeExpiredSurveys, startDeadlineWatcher };

