const prisma = require("../db");

const detailInclude = {
  creator: { select: { user_id: true, nickname: true } },
  questions: {
    include: { options: { orderBy: { order_index: "asc" } } },
    orderBy: { order_index: "asc" },
  },
  _count: { select: { participations: true } },
};

const accessMetaInclude = {
  creator: { select: { user_id: true, nickname: true } },
  _count: { select: { participations: true } },
};

class SurveyRepository {
  findById(id, include = detailInclude) {
    return prisma.survey.findUnique({ where: { survey_id: id }, include });
  }

  findAccessMeta(id) {
    return this.findById(id, accessMetaInclude);
  }

  async listCatalog({ where, orderBy, skip, take }) {
    const [items, total] = await Promise.all([
      prisma.survey.findMany({
        where,
        include: {
          creator: { select: { user_id: true, nickname: true } },
          _count: { select: { participations: true } },
        },
        orderBy,
        skip,
        take,
      }),
      prisma.survey.count({ where }),
    ]);
    return { items, total };
  }

  create(data) {
    return prisma.survey.create({ data, include: detailInclude });
  }

  replaceDraft(id, data) {
    return prisma.$transaction(async (tx) => {
      await tx.question.deleteMany({ where: { survey_id: id } });
      return tx.survey.update({
        where: { survey_id: id },
        data,
        include: detailInclude,
      });
    });
  }

  update(id, data, include) {
    return prisma.survey.update({
      where: { survey_id: id },
      data,
      ...(include ? { include } : {}),
    });
  }

  remove(id) {
    return prisma.survey.delete({ where: { survey_id: id } });
  }

  async listOwned({ where, skip, take }) {
    const [items, total] = await Promise.all([
      prisma.survey.findMany({
        where,
        include: {
          creator: { select: { user_id: true, nickname: true } },
          _count: { select: { participations: true, questions: true } },
        },
        orderBy: { created_at: "desc" },
        skip,
        take,
      }),
      prisma.survey.count({ where }),
    ]);
    return { items, total };
  }

  async listForAdmin({ where, skip, take }) {
    const [items, total] = await Promise.all([
      prisma.survey.findMany({
        where,
        include: {
          creator: { select: { user_id: true, nickname: true } },
          _count: { select: { participations: true, questions: true } },
        },
        orderBy: { created_at: "desc" },
        skip,
        take,
      }),
      prisma.survey.count({ where }),
    ]);
    return { items, total };
  }

  findExpiredIds(now, surveyId) {
    return prisma.survey.findMany({
      where: {
        status: "active",
        deadline: { not: null, lte: now },
        ...(surveyId !== undefined ? { survey_id: surveyId } : {}),
      },
      select: { survey_id: true },
    });
  }

  closeExpiredIds(ids, completedAt) {
    if (!ids.length) return { count: 0 };
    return prisma.survey.updateMany({
      where: { survey_id: { in: ids }, status: "active" },
      data: { status: "completed", completed_at: completedAt },
    });
  }
}

module.exports = new SurveyRepository();
module.exports.detailInclude = detailInclude;

