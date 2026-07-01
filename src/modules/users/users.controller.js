'use strict';

const Joi = require('joi');
const usersService = require('./users.service');

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(150),
  avatarUrl: Joi.string().uri().allow('', null),
  currentPassword: Joi.string().min(8),
  newPassword: Joi.string().min(8),
}).with('newPassword', 'currentPassword');

async function me(req, res, next) {
  try {
    const user = await usersService.getProfile(req.user.id);
    return res.json(user);
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const { error, value } = updateProfileSchema.validate(req.body);
    if (error) return next(error);

    const user = await usersService.updateProfile(req.user.id, value);
    return res.json(user);
  } catch (err) {
    return next(err);
  }
}

module.exports = { me, updateMe };
