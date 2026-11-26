const express = require("express");
const userRepository = require("../repositories/user.repository");
const surveyRepository = require("../repositories/survey.repository");
const participationRepository = require("../repositories/participation.repository");
const voteRepository = require("../repositories/vote.repository");
const asyncHandler = require("../utils/async-handler");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { closeExpiredSurveys } = require("../services/deadlines");
const { publicUser, surveyCard, answerMap } = require("../utils/serializers");
const { badRequest, notFound } = require("../utils/errors");
const {
  parsePositiveInt,
  parsePagination,
  paginationMeta,
} = require("../utils/validation");

const router = express.Router();
router.use(requireAuth);

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const userId = req.auth.user.user_id;
    const stats = await userRepository.profileStats(userId);
    res.json({
      ...publicUser(req.auth.user),
      stats,
    });
  }),
);

router.get(
  "/me/surveys",
  asyncHandler(async (req, res) => {
    await closeExpiredSurveys();
    const userId = req.auth.user.user_id;
    const { page, limit, skip } = parsePagination(req.query);
    const allowedStatuses = ["draft", "active", "completed"];
    if (req.query.status && !allowedStatuses.includes(req.query.status)) {
      throw badRequest("status должен быть draft, active или completed");
    }
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      creator_id: userId,
      ...(req.query.status ? { status: req.query.status } : {}),
      ...(search ? { title: { contains: search, mode: "insensitive" } } : {}),
    };

    const { items: surveys, total } = await surveyRepository.listOwned({
      where,
      skip,
      take: limit,
    });

    res.json({
      items: surveys.map((survey) => ({
        ...surveyCard(survey),
        questions_count: survey._count.questions,
      })),
      pagination: paginationMeta({ page, limit, total }),
    });
  }),
);

router.get(
  "/me/participations",
  asyncHandler(async (req, res) => {
    await closeExpiredSurveys();
    const userId = req.auth.user.user_id;
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      user_id: userId,
      ...(search
        ? { survey: { title: { contains: search, mode: "insensitive" } } }
        : {}),
    };

    const { items: participations, total } = await participationRepository.listForUser({
      where,
      skip,
      take: limit,
    });

    const surveyIds = participations.map((item) => item.survey_id);
    const votes = await voteRepository.findUserVotesForSurveys(userId, surveyIds);
    const votesBySurvey = new Map();
    for (const vote of votes) {
      const surveyId = vote.option.question.survey_id;
      if (!surveyId) continue;
      if (!votesBySurvey.has(surveyId)) votesBySurvey.set(surveyId, []);
      votesBySurvey.get(surveyId).push(vote);
    }

    res.json({
      items: participations.map((item) => ({
        survey: {
          ...surveyCard(item.survey),
          questions: item.survey.questions,
        },
        completed_at: item.completed_at,
        my_answers: answerMap(votesBySurvey.get(item.survey_id) || []),
      })),
      pagination: paginationMeta({ page, limit, total }),
    });
  }),
);

router.get(
  "/",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = search
      ? {
          OR: [
            { nickname: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};
    const { items: users, total } = await userRepository.list({
      where,
      skip,
      take: limit,
    });
    res.json({
      items: users.map((user) => ({
        ...publicUser(user),
        stats: {
          created_count: user._count.surveys,
          completed_count: user._count.participations,
        },
      })),
      pagination: paginationMeta({ page, limit, total }),
    });
  }),
);

const setActive = (isActive) =>
  asyncHandler(async (req, res) => {
    const userId = parsePositiveInt(req.params.id, "id");
    if (!isActive && userId === req.auth.user.user_id) {
      throw badRequest("Администратор не может заблокировать собственный аккаунт");
    }
    const user = await userRepository.findById(userId);
    if (!user) throw notFound("Пользователь не найден");

    const updated = await userRepository.setActive(userId, isActive);
    res.json(publicUser(updated));
  });

router.patch("/:id/block", requireAdmin, setActive(false));
router.patch("/:id/unblock", requireAdmin, setActive(true));

module.exports = router;

