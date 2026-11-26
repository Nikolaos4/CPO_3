const prisma = require("../db");

class ResultsRepository {
  loadSurveySource(surveyId) {
    return prisma.survey.findUnique({
      where: { survey_id: surveyId },
      include: {
        questions: {
          include: { options: { orderBy: { order_index: "asc" } } },
          orderBy: { order_index: "asc" },
        },
        participations: {
          orderBy: { completed_at: "asc" },
          include: {
            user: {
              select: {
                user_id: true,
                nickname: true,
                email: true,
                votes: {
                  where: { option: { question: { survey_id: surveyId } } },
                  include: { option: true },
                },
              },
            },
          },
        },
      },
    });
  }
}

module.exports = new ResultsRepository();

