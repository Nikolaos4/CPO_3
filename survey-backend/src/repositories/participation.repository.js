const prisma = require("../db");
const { badRequest, conflict } = require("../utils/errors");

class ParticipationRepository {
  findByUserAndSurvey(userId, surveyId, client = prisma) {
    return client.participation.findUnique({
      where: { user_id_survey_id: { user_id: userId, survey_id: surveyId } },
    });
  }

  countByUser(userId) {
    return prisma.participation.count({ where: { user_id: userId } });
  }

  async listForUser({ where, skip, take }) {
    const [items, total] = await Promise.all([
      prisma.participation.findMany({
        where,
        include: {
          survey: {
            include: {
              creator: { select: { user_id: true, nickname: true } },
              questions: {
                include: { options: { orderBy: { order_index: "asc" } } },
                orderBy: { order_index: "asc" },
              },
              _count: { select: { participations: true } },
            },
          },
        },
        orderBy: { completed_at: "desc" },
        skip,
        take,
      }),
      prisma.participation.count({ where }),
    ]);
    return { items, total };
  }

  completeSurvey({ surveyId, userId, expectedQuestionIds }) {
    return prisma.$transaction(
      async (tx) => {
        const current = await tx.survey.findUnique({ where: { survey_id: surveyId } });
        if (
          !current ||
          current.status !== "active" ||
          (current.deadline && current.deadline <= new Date())
        ) {
          throw conflict("Опрос больше не активен");
        }
        const existing = await this.findByUserAndSurvey(userId, surveyId, tx);
        if (existing) throw conflict("Опрос уже пройден");

        const votes = await tx.vote.findMany({
          where: { user_id: userId, option: { question: { survey_id: surveyId } } },
          include: { option: true },
        });
        const answered = new Set(votes.map((vote) => vote.option.question_id));
        const missing = expectedQuestionIds.filter((questionId) => !answered.has(questionId));
        if (missing.length) {
          throw badRequest("Необходимо ответить на все вопросы", {
            missing_question_ids: missing,
          });
        }
        return tx.participation.create({
          data: { user_id: userId, survey_id: surveyId },
        });
      },
      { isolationLevel: "Serializable" },
    );
  }
}

module.exports = new ParticipationRepository();

