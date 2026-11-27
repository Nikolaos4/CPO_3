const config = require("../config");
const sessionRepository = require("../repositories/auth-session.repository");
const { hashToken, signAccessToken, signRefreshToken } = require("../utils/jwt");

const tokenResponse = (user, sessionId, refresh_token) => ({
  access_token: signAccessToken({
    userId: user.user_id,
    sessionId,
    role: user.role.role_name,
  }),
  refresh_token: refresh_token,
  token_type: "Bearer",
  expires_in: Math.floor(config.jwt.accessExpiresMs / 1000),
  refresh_expires_in: Math.floor(config.jwt.refreshExpiresMs / 1000),
});

const createSessionAndTokens = async (user) => {
  const session = await sessionRepository.create(
    user.user_id,
    new Date(Date.now() + config.jwt.refreshExpiresMs),
  );
  const refreshToken = signRefreshToken({
    userId: user.user_id,
    sessionId: session.session_id,
  });
  await sessionRepository.updateRefresh(
    session.session_id,
    hashToken(refreshToken),
  );
  return tokenResponse(user, session.session_id, refreshToken);
};

const rotateRefreshToken = async (session) => {
  const refreshToken = signRefreshToken({
    userId: session.user_id,
    sessionId: session.session_id,
  });
  await sessionRepository.updateRefresh(
    session.session_id,
    hashToken(refreshToken),
    new Date(Date.now() + config.jwt.refreshExpiresMs),
  );
  return tokenResponse(session.user, session.session_id, refreshToken);
};

module.exports = { createSessionAndTokens, rotateRefreshToken };
