'use strict';

const mediaService = require('./media.service');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB — generous for blog cover images

async function upload(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided (field name must be "file")' });
    }
    if (!ALLOWED_MIME_TYPES.includes(req.file.mimetype)) {
      return res.status(400).json({ error: `Unsupported file type: ${req.file.mimetype}` });
    }
    if (req.file.size > MAX_SIZE_BYTES) {
      return res.status(400).json({ error: 'File exceeds 5MB limit' });
    }

    const media = await mediaService.uploadMedia(req.file, req.user.id, req.body.altText);
    return res.status(201).json(media);
  } catch (err) {
    return next(err);
  }
}

async function destroy(req, res, next) {
  try {
    await mediaService.deleteMedia(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = { upload, destroy, ALLOWED_MIME_TYPES, MAX_SIZE_BYTES };
