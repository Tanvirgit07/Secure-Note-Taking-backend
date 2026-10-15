import { Router } from 'express';
import { NoteController } from './note.controller.js';
import { authMiddleware } from '../../common/middlewares/auth.middleware.js';
import { validate } from '../../common/middlewares/validate.middleware.js';
import { createNoteSchema, updateNoteSchema, listNotesQuerySchema } from './note.validation.js';

const router = Router();

// All notes routes require authentication
router.use(authMiddleware);

// GET /api/notes?page=1&limit=10&all=true
router.get('/', validate(listNotesQuerySchema, 'query'), NoteController.getNotes);

// POST /api/notes
router.post('/', validate(createNoteSchema), NoteController.createNote);

// GET /api/notes/:id
router.get('/:id', NoteController.getNoteById);

// PUT /api/notes/:id
router.put('/:id', validate(updateNoteSchema), NoteController.updateNote);

// DELETE /api/notes/:id
router.delete('/:id', NoteController.deleteNote);

export const noteRoutes = router;

