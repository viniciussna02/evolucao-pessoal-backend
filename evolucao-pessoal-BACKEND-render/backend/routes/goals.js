const express = require('express');
const router = express.Router();
const db = require('../db/database');

router.get('/', (req, res) => {
  const { status } = req.query;
  const rows = status
    ? db.prepare('SELECT * FROM goals WHERE status = ? ORDER BY created_at DESC').all(status)
    : db.prepare('SELECT * FROM goals ORDER BY created_at DESC').all();
  res.json(rows);
});

router.post('/', (req, res) => {
  const { goal_type, description, target_value } = req.body;
  if (!goal_type || !description) return res.status(400).json({ error: 'goal_type e description são obrigatórios' });
  const info = db.prepare(`
    INSERT INTO goals (goal_type, description, target_value) VALUES (?, ?, ?)
  `).run(goal_type, description, target_value ?? null);
  res.status(201).json(db.prepare('SELECT * FROM goals WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const { status, description, target_value } = req.body;
  db.prepare(`
    UPDATE goals SET status = COALESCE(?, status), description = COALESCE(?, description),
    target_value = COALESCE(?, target_value) WHERE id = ?
  `).run(status, description, target_value, req.params.id);
  res.json(db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM goals WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

module.exports = router;
