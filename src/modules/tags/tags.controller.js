'use strict';

const Joi = require('joi');
const tagsService = require('./tags.service');

const createTagSchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  description: Joi.string().max(200).allow('', null),
  colorHex: Joi.string()
    .pattern(/^#[0-9a-fA-F]{6}$/)
    .allow('', null),
});

async function index(req, res, next) {
  try {
    const tags = await tagsService.listTags();
    return res.json(tags);
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = createTagSchema.validate(req.body);
    if (error) return next(error);

    const tag = await tagsService.createTag(value);
    return res.status(201).json(tag);
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    await tagsService.deleteTag(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = { index, create, destroy };
