const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Listar treinos (com exercícios agregados), opcionalmente por período
router.get('/', (req, res) => {
  const { from, to } = req.query;
  let workouts;
  if (from && to) {
    workouts = db.prepare('SELECT * FROM workouts WHERE date BETWEEN ? AND ? ORDER BY date ASC').all(from, to);
  } else {
    workouts = db.prepare('SELECT * FROM workouts ORDER BY date DESC').all();
  }
  const exStmt = db.prepare('SELECT * FROM exercise_logs WHERE workout_id = ?');
  const result = workouts.map(w => ({ ...w, exercises: exStmt.all(w.id) }));
  res.json(result);
});

router.get('/:id', (req, res) => {
  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(req.params.id);
  if (!workout) return res.status(404).json({ error: 'Treino não encontrado' });
  workout.exercises = db.prepare('SELECT * FROM exercise_logs WHERE workout_id = ?').all(workout.id);
  res.json(workout);
});

// Criar treino (com lista de exercícios opcional)
router.post('/', (req, res) => {
  const { date, workout_type, planned = 1, completed = 0, duration_min, notes, exercises = [] } = req.body;
  if (!date) return res.status(400).json({ error: 'date é obrigatório' });

  const insertWorkout = db.prepare(`
    INSERT INTO workouts (date, workout_type, planned, completed, duration_min, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertExercise = db.prepare(`
    INSERT INTO exercise_logs (workout_id, name, sets, reps, load_kg, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    const info = insertWorkout.run(date, workout_type, planned ? 1 : 0, completed ? 1 : 0, duration_min, notes);
    const workoutId = info.lastInsertRowid;
    for (const ex of exercises) {
      insertExercise.run(workoutId, ex.name, ex.sets, ex.reps, ex.load_kg, ex.notes || null);
    }
    return workoutId;
  });

  const workoutId = tx();
  const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(workoutId);
  workout.exercises = db.prepare('SELECT * FROM exercise_logs WHERE workout_id = ?').all(workoutId);
  res.status(201).json(workout);
});

router.put('/:id', (req, res) => {
  const { workout_type, planned, completed, duration_min, notes } = req.body;
  db.prepare(`
    UPDATE workouts SET workout_type = ?, planned = ?, completed = ?, duration_min = ?, notes = ?
    WHERE id = ?
  `).run(workout_type, planned ? 1 : 0, completed ? 1 : 0, duration_min, notes, req.params.id);
  res.json(db.prepare('SELECT * FROM workouts WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM workouts WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

// Última vez que um exercício específico foi feito (para sugestão de progressão)
router.get('/exercise/:name/last', (req, res) => {
  const row = db.prepare(`
    SELECT el.*, w.date FROM exercise_logs el
    JOIN workouts w ON w.id = el.workout_id
    WHERE el.name = ? ORDER BY w.date DESC LIMIT 1
  `).get(req.params.name);
  res.json(row || null);
});

module.exports = router;
