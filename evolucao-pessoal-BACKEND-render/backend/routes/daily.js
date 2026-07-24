const express = require('express');
const router = express.Router();
const db = require('../db/database');

// ---------- Água ----------
router.get('/water', (req, res) => {
  const { from, to } = req.query;
  const rows = (from && to)
    ? db.prepare('SELECT * FROM water_logs WHERE date BETWEEN ? AND ? ORDER BY date ASC').all(from, to)
    : db.prepare('SELECT * FROM water_logs ORDER BY date DESC').all();
  res.json(rows);
});

router.post('/water', (req, res) => {
  const { date, amount_ml } = req.body;
  if (!date || amount_ml == null) return res.status(400).json({ error: 'date e amount_ml são obrigatórios' });
  db.prepare(`
    INSERT INTO water_logs (date, amount_ml) VALUES (?, ?)
    ON CONFLICT(date) DO UPDATE SET amount_ml = ?
  `).run(date, amount_ml, amount_ml);
  res.status(201).json(db.prepare('SELECT * FROM water_logs WHERE date = ?').get(date));
});

// incrementa (ex: bebeu +250ml agora)
router.post('/water/increment', (req, res) => {
  const { date, delta_ml } = req.body;
  const existing = db.prepare('SELECT * FROM water_logs WHERE date = ?').get(date);
  const newAmount = (existing?.amount_ml || 0) + Number(delta_ml || 0);
  db.prepare(`
    INSERT INTO water_logs (date, amount_ml) VALUES (?, ?)
    ON CONFLICT(date) DO UPDATE SET amount_ml = ?
  `).run(date, newAmount, newAmount);
  res.json(db.prepare('SELECT * FROM water_logs WHERE date = ?').get(date));
});

// ---------- Humor ----------
router.get('/mood', (req, res) => {
  const { from, to } = req.query;
  const rows = (from && to)
    ? db.prepare('SELECT * FROM mood_logs WHERE date BETWEEN ? AND ? ORDER BY date ASC').all(from, to)
    : db.prepare('SELECT * FROM mood_logs ORDER BY date DESC').all();
  res.json(rows);
});

router.post('/mood', (req, res) => {
  const { date, mood, note } = req.body;
  if (!date || mood == null) return res.status(400).json({ error: 'date e mood são obrigatórios' });
  db.prepare(`
    INSERT INTO mood_logs (date, mood, note) VALUES (?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET mood = ?, note = ?
  `).run(date, mood, note, mood, note);
  res.status(201).json(db.prepare('SELECT * FROM mood_logs WHERE date = ?').get(date));
});

// ---------- Diário ----------
router.get('/journal', (req, res) => {
  const { date, from, to } = req.query;
  if (date) return res.json(db.prepare('SELECT * FROM journal_entries WHERE date = ?').get(date) || null);
  const rows = (from && to)
    ? db.prepare('SELECT * FROM journal_entries WHERE date BETWEEN ? AND ? ORDER BY date ASC').all(from, to)
    : db.prepare('SELECT * FROM journal_entries ORDER BY date DESC').all();
  res.json(rows);
});

router.post('/journal', (req, res) => {
  const { date, text } = req.body;
  if (!date || !text) return res.status(400).json({ error: 'date e text são obrigatórios' });
  db.prepare(`
    INSERT INTO journal_entries (date, text) VALUES (?, ?)
    ON CONFLICT(date) DO UPDATE SET text = ?, updated_at = datetime('now')
  `).run(date, text, text);
  res.status(201).json(db.prepare('SELECT * FROM journal_entries WHERE date = ?').get(date));
});

// ---------- Resumo do dia (usado pelo Dashboard e Calendário) ----------
router.get('/day/:date', (req, res) => {
  const { date } = req.params;
  const weight = db.prepare('SELECT * FROM weight_logs WHERE date = ?').get(date) || null;
  const water = db.prepare('SELECT * FROM water_logs WHERE date = ?').get(date) || null;
  const mood = db.prepare('SELECT * FROM mood_logs WHERE date = ?').get(date) || null;
  const journal = db.prepare('SELECT * FROM journal_entries WHERE date = ?').get(date) || null;
  const meals = db.prepare('SELECT * FROM meals WHERE date = ?').all(date);
  const workouts = db.prepare('SELECT * FROM workouts WHERE date = ?').all(date);
  const exStmt = db.prepare('SELECT * FROM exercise_logs WHERE workout_id = ?');
  workouts.forEach(w => { w.exercises = exStmt.all(w.id); });

  res.json({ date, weight, water, mood, journal, meals, workouts });
});

module.exports = router;
