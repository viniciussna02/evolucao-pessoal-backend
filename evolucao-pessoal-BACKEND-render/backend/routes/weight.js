const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Listar (opcional: ?from=YYYY-MM-DD&to=YYYY-MM-DD)
router.get('/', (req, res) => {
  const { from, to } = req.query;
  let rows;
  if (from && to) {
    rows = db.prepare('SELECT * FROM weight_logs WHERE date BETWEEN ? AND ? ORDER BY date ASC').all(from, to);
  } else {
    rows = db.prepare('SELECT * FROM weight_logs ORDER BY date ASC').all();
  }
  res.json(rows);
});

// Criar ou atualizar peso do dia (upsert por date)
router.post('/', (req, res) => {
  const { date, weight_kg } = req.body;
  if (!date || weight_kg == null) {
    return res.status(400).json({ error: 'date e weight_kg são obrigatórios' });
  }
  db.prepare(`
    INSERT INTO weight_logs (date, weight_kg) VALUES (?, ?)
    ON CONFLICT(date) DO UPDATE SET weight_kg = excluded.weight_kg
  `).run(date, weight_kg);
  const row = db.prepare('SELECT * FROM weight_logs WHERE date = ?').get(date);
  res.status(201).json(row);
});

router.delete('/:date', (req, res) => {
  db.prepare('DELETE FROM weight_logs WHERE date = ?').run(req.params.date);
  res.status(204).end();
});

module.exports = router;
