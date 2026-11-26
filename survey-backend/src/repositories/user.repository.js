const prisma = require("../db");

class UserRepository {
  findRegistrationConflict(email, nickname) {
    return prisma.user.findFirst({
      where: { OR: [{ email }, { nickname }] },
      select: { email: true, nickname: true },
    });
  }

  findByEmailWithRole(email) {
    return prisma.user.findUnique({ where: { email }, include: { role: true } });
  }

  findById(userId) {
    return prisma.user.findUnique({ where: { user_id: userId } });
  }

  ensureRole(roleName) {
    return prisma.role.upsert({
      where: { role_name: roleName },
      update: {},
      create: { role_name: roleName },
    });
  }

  create(data) {
    return prisma.user.create({ data, include: { role: true } });
  }

  async profileStats(userId) {
    const [createdCount, completedCount] = await Promise.all([
      prisma.survey.count({ where: { creator_id: userId } }),
      prisma.participation.count({ where: { user_id: userId } }),
    ]);
    return { created_count: createdCount, completed_count: completedCount };
  }

  async list({ where, skip, take }) {
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          role: true,
          _count: { select: { surveys: true, participations: true } },
        },
        orderBy: { created_at: "desc" },
        skip,
        take,
      }),
      prisma.user.count({ where }),
    ]);
    return { items, total };
  }

  setActive(userId, isActive) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { user_id: userId },
        data: { is_active: isActive },
        include: { role: true },
      });
      if (!isActive) {
        await tx.authSession.updateMany({
          where: { user_id: userId, revoked_at: null },
          data: { revoked_at: new Date(), refresh_token_hash: null },
        });
      }
      return user;
    });
  }
}

module.exports = new UserRepository();

