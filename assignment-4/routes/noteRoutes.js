const express = require('express');
const mongoose = require('mongoose');
const Note = require('../models/Note');
const appEvents = require('../events/appEvents');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// All notes routes require valid JWT authentication
router.use(verifyToken);

// POST /api/notes
router.post('/', async (req, res, next) => {
  try {
    const { title, content } = req.body || {};
    if (!title || !content) {
      return res.status(400).json({ message: 'title and content are required' });
    }

    const note = await Note.create({
      title: String(title).trim(),
      content: String(content).trim(),
      owner: req.user.id,
    });

    appEvents.emit('note:created', {
      noteId: note._id.toString(),
      owner: req.user.id,
      title: note.title,
    });

    return res.status(201).json(note);
  } catch (err) {
    return next(err);
  }
});

// GET /api/notes — List authenticated user's notes
router.get('/', async (req, res, next) => {
  try {
    const notes = await Note.find({ owner: req.user.id }).sort({ createdAt: 1 });
    return res.status(200).json(notes);
  } catch (err) {
    return next(err);
  }
});

// GET /api/notes/:id
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const isOwner = note.owner.toString() === req.user.id;
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    return res.status(200).json(note);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/notes/:id
router.put('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const isOwner = note.owner.toString() === req.user.id;
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    const { title, content } = req.body || {};
    if (title !== undefined) note.title = String(title).trim();
    if (content !== undefined) note.content = String(content).trim();

    await note.save();

    appEvents.emit('note:updated', {
      noteId: note._id.toString(),
      owner: req.user.id,
    });

    return res.status(200).json(note);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/notes/:id
router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const isOwner = note.owner.toString() === req.user.id;
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    await note.deleteOne();

    appEvents.emit('note:deleted', {
      noteId: note._id.toString(),
      owner: req.user.id,
    });

    return res.status(200).json({
      message: 'Note deleted',
      id: note._id.toString(),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
