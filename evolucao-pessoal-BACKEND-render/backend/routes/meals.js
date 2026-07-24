const express = require('express');
const router = express.Router();
const db = require('../db/database');

router.get('/', (req, res) => {
  const { date, from, to } = req.query;
  let rows;
  if (date) {
    rows = db.prepare('SELECT * FROM meals WHERE date = ? ORDER BY id ASC').all(date);
  } else if (from && to) {
    rows = db.prepare('SELECT * FROM meals WHERE date BETWEEN ? AND ? ORDER BY date ASC').all(from, to);
  } else {
    rows = db.prepare('SELECT * FROM meals ORDER BY date DESC').all();
  }
  res.json(rows);
});

router.post('/', (req, res) => {
  const { date, meal_type, description, off_plan = 0, binge = 0 } = req.body;
  if (!date || !meal_type || !description) {
    return res.status(400).json({ error: 'date, meal_type e description são obrigatórios' });
  }
  const info = db.prepare(`
    INSERT INTO meals (date, meal_type, description, off_plan, binge) VALUES (?, ?, ?, ?, ?)
  `).run(date, meal_type, description, off_plan ? 1 : 0, binge ? 1 : 0);
  res.status(201).json(db.prepare('SELECT * FROM meals WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const { meal_type, description, off_plan, binge } = req.body;
  db.prepare(`
    UPDATE meals SET meal_type = ?, description = ?, off_plan = ?, binge = ? WHERE id = ?
  `).run(meal_type, description, off_plan ? 1 : 0, binge ? 1 : 0, req.params.id);
  res.json(db.prepare('SELECT * FROM meals WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM meals WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

module.exports = router;
