const express = require('express');
const User = require('../models/User');
const Note = require('../models/Note');
const Message = require('../models/Message');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// RBAC: all admin routes require a valid JWT AND role === 'admin'
router.use(verifyToken, authorizeRoles('admin'));

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.status(200).json({ count: users.length, users });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/notes
router.get('/notes', async (req, res, next) => {
  try {
    const notes = await Note.find().populate('owner', 'username email role').sort({ createdAt: -1 });
    return res.status(200).json({ count: notes.length, notes });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [totalUsers, totalNotes, totalMessages] = await Promise.all([
      User.countDocuments(),
      Note.countDocuments(),
      Message.countDocuments(),
    ]);
    return res.status(200).json({ totalUsers, totalNotes, totalMessages });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
