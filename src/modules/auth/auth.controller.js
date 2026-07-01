'use strict';

const Joi = require('joi');
const authService = require('./auth.service');
const env = require('../../config/env');

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

/** Cookie options for the httpOnly refresh-token cookie. */
function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth/refresh',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, mirrors JWT_REFRESH_EXPIRES_IN default
  };
}

async function login(req, res, next) {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) return next(error);

    const { user, accessToken, refreshToken } = await authService.login(
      value.email,
      value.password
    );

    res.cookie('refreshToken', refreshToken, refreshCookieOptions());
    return res.json({ user, accessToken });
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ error: 'No refresh token provided' });
    }

    const { accessToken, refreshToken } = await authService.refresh(token);
    res.cookie('refreshToken', refreshToken, refreshCookieOptions());
    return res.json({ accessToken });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res) {
  res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
  return res.status(204).send();
}

module.exports = { login, refresh, logout };
