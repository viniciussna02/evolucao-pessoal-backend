require('dotenv').config();
const express = require('express');
const cors = require('cors');

const db = require('./db/database');
const { scheduleFromSettings } = require('./services/scheduler');

const app = express();
app.use(cors());
app.use(express.json());

// Rotas
app.use('/api/weight', require('./routes/weight'));
app.use('/api/workouts', require('./routes/workouts'));
app.use('/api/meals', require('./routes/meals'));
app.use('/api/goals', require('./routes/goals'));
app.use('/api', require('./routes/daily'));       // /api/water, /api/mood, /api/journal, /api/day/:date
app.use('/api/reports', require('./routes/reports'));
app.use('/api/ai', require('./routes/ai'));

// Perfil
app.get('/api/profile', (req, res) => {
  res.json(db.prepare('SELECT * FROM profile WHERE id = 1').get());
});
app.put('/api/profile', (req, res) => {
  const { name, height_cm, goal_weight_kg, main_objective, water_goal_ml } = req.body;
  db.prepare(`
    UPDATE profile SET
      name = COALESCE(?, name),
      height_cm = COALESCE(?, height_cm),
      goal_weight_kg = COALESCE(?, goal_weight_kg),
      main_objective = COALESCE(?, main_objective),
      water_goal_ml = COALESCE(?, water_goal_ml),
      updated_at = datetime('now')
    WHERE id = 1
  `).run(name, height_cm, goal_weight_kg, main_objective, water_goal_ml);
  res.json(db.prepare('SELECT * FROM profile WHERE id = 1').get());
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  scheduleFromSettings();
});
