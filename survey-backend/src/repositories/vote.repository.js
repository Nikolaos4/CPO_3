const prisma = require("../db");
const { conflict } = require("../utils/errors");

class VoteRepository {
  findUserSurveyVotes(userId, surveyId) {
    return prisma.vote.findMany({
      where: { user_id: userId, option: { question: { survey_id: surveyId } } },
      include: { option: true },
    });
  }

  findUserVotesForSurveys(userId, surveyIds) {
    if (!surveyIds.length) return Promise.resolve([]);
    return prisma.vote.findMany({
      where: {
        user_id: userId,
        option: { question: { survey_id: { in: surveyIds } } },
      },
      include: { option: { include: { question: { select: { survey_id: true } } } } },
    });
  }

  replaceAnswers({ surveyId, userId, answers }) {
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
        const completed = await tx.participation.findUnique({
          where: { user_id_survey_id: { user_id: userId, survey_id: surveyId } },
        });
        if (completed) throw conflict("Опрос уже пройден");

        const replacedOptionIds = answers.flatMap((answer) =>
          answer.question.options.map((option) => option.option_id),
        );
        const selectedOptionIds = answers.flatMap((answer) => answer.optionIds);

        await tx.vote.deleteMany({
          where: { user_id: userId, option_id: { in: replacedOptionIds } },
        });
        await tx.vote.createMany({
          data: selectedOptionIds.map((optionId) => ({
            user_id: userId,
            option_id: optionId,
          })),
        });
      },
      { isolationLevel: "Serializable" },
    );
  }

  deleteUserSurveyVotes(userId, optionIds) {
    return prisma.vote.deleteMany({
      where: { user_id: userId, option_id: { in: optionIds } },
    });
  }
}

module.exports = new VoteRepository();

