'use strict';

const Joi = require('joi');

const uuid = Joi.string().guid({ version: ['uuidv4'] });

const createPostSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  content: Joi.string().min(1).required(),
  excerpt: Joi.string().max(300).allow('', null),
  coverImageUrl: Joi.string().uri().allow('', null),
  tagIds: Joi.array().items(uuid).default([]),
  metaTitle: Joi.string().max(70).allow('', null),
  metaDescription: Joi.string().max(160).allow('', null),
  canonicalUrl: Joi.string().uri().allow('', null),
  ogImageUrl: Joi.string().uri().allow('', null),
  schemaType: Joi.string().valid('Article', 'BlogPosting').default('BlogPosting'),
});

const updatePostSchema = createPostSchema.fork(['title', 'content'], (schema) =>
  schema.optional()
);

const paginationQuerySchema = Joi.object({
  cursor: Joi.string().allow('', null),
  limit: Joi.number().integer().min(1).max(50).default(10),
  tag: Joi.string().allow('', null),
  search: Joi.string().allow('', null),
});

module.exports = { createPostSchema, updatePostSchema, paginationQuerySchema };
