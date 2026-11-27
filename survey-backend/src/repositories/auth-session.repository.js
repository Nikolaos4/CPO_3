const prisma = require("../db");

class AuthSessionRepository {
  create(userId, expiresAt) {
    return prisma.authSession.create({
      data: { user_id: userId, expires_at: expiresAt },
    });
  }

  findWithUser(sessionId) {
    return prisma.authSession.findUnique({
      where: { session_id: sessionId },
      include: { user: { include: { role: true } } },
    });
  }

  updateRefresh(sessionId, refreshTokenHash, expiresAt) {
    return prisma.authSession.update({
      where: { session_id: sessionId },
      data: {
        refresh_token_hash: refreshTokenHash,
        ...(expiresAt ? { expires_at: expiresAt } : {}),
      },
    });
  }

  revoke(sessionId) {
    return prisma.authSession.update({
      where: { session_id: sessionId },
      data: { revoked_at: new Date(), refresh_token_hash: null },
    });
  }
}

module.exports = new AuthSessionRepository();
