'use strict';

const crypto = require('crypto');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const { query } = require('../../config/database');
const env = require('../../config/env');

let supabase = null;
function getSupabaseClient() {
  if (!supabase) {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) {
      const err = new Error(
        'Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY.'
      );
      err.status = 500;
      throw err;
    }
    supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY);
  }
  return supabase;
}

function buildStoragePath(originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const unique = crypto.randomBytes(16).toString('hex');
  return `uploads/${unique}${ext}`;
}

/**
 * Uploads a buffer (from multer's memoryStorage) to the free 1GB Supabase
 * Storage bucket, records it in the `media` table, and returns the public URL.
 */
async function uploadMedia(file, uploadedBy, altText) {
  const client = getSupabaseClient();
  const storagePath = buildStoragePath(file.originalname);

  const { error: uploadError } = await client.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    const err = new Error(`Upload failed: ${uploadError.message}`);
    err.status = 502;
    throw err;
  }

  const { data: publicUrlData } = client.storage
    .from(env.SUPABASE_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  const url = publicUrlData.publicUrl;

  const { rows } = await query(
    `INSERT INTO media (filename, url, mime_type, size_bytes, alt_text, uploaded_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [file.originalname, url, file.mimetype, file.size, altText || null, uploadedBy]
  );

  return rows[0];
}

async function deleteMedia(id) {
  const { rows } = await query('SELECT * FROM media WHERE id = $1', [id]);
  if (rows.length === 0) {
    const err = new Error('Media not found');
    err.status = 404;
    throw err;
  }

  const media = rows[0];
  const client = getSupabaseClient();
  const storagePath = media.url.split(`${env.SUPABASE_STORAGE_BUCKET}/`).pop();

  await client.storage.from(env.SUPABASE_STORAGE_BUCKET).remove([storagePath]);
  await query('DELETE FROM media WHERE id = $1', [id]);
}

module.exports = { uploadMedia, deleteMedia };
