'use strict';

/**
 * Role guard. Must run AFTER the `auth` middleware (needs req.user).
 * Use as: router.delete('/:id', auth, adminOnly, controller.destroy)
 */
function adminOnly(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin role required for this action' });
  }
  return next();
}

/**
 * Looser guard for routes editors AND admins may use (most write routes).
 */
function editorOrAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!['admin', 'editor'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Editor or admin role required' });
  }
  return next();
}

module.exports = adminOnly;
module.exports.adminOnly = adminOnly;
module.exports.editorOrAdmin = editorOrAdmin;
