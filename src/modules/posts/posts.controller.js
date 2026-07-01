'use strict';

const postsService = require('./posts.service');
const {
  createPostSchema,
  updatePostSchema,
  paginationQuerySchema,
} = require('./posts.validator');

async function index(req, res, next) {
  try {
    const { error, value } = paginationQuerySchema.validate(req.query);
    if (error) return next(error);

    const result = await postsService.getPaginatedPosts(value);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function show(req, res, next) {
  try {
    const viewerIp = req.ip;
    const post = await postsService.getPostBySlug(req.params.slug, viewerIp);
    return res.json(post);
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = createPostSchema.validate(req.body);
    if (error) return next(error);

    const post = await postsService.createPost(value, req.user.id);
    return res.status(201).json(post);
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const { error, value } = updatePostSchema.validate(req.body);
    if (error) return next(error);

    const post = await postsService.updatePost(req.params.id, value);
    return res.json(post);
  } catch (err) {
    return next(err);
  }
}

async function publish(req, res, next) {
  try {
    const post = await postsService.publishPost(req.params.id);
    return res.json(post);
  } catch (err) {
    return next(err);
  }
}

async function unpublish(req, res, next) {
  try {
    const post = await postsService.unpublishPost(req.params.id);
    return res.json(post);
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    await postsService.deletePost(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = { index, show, create, update, publish, unpublish, destroy };
