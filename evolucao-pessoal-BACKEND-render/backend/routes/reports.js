const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { generateWeeklyReport } = require('../services/reportGenerator');
const { scheduleFromSettings } = require('../services/scheduler');
const { format, startOfWeek, endOfWeek } = require('date-fns');

// Listar relatórios (histórico)
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id, week_start, week_end, generated_at FROM weekly_reports ORDER BY week_start DESC').all();
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM weekly_reports WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Relatório não encontrado' });
  res.json({ ...row, content: JSON.parse(row.content_json) });
});

// Gerar relatório da semana atual manualmente
router.post('/generate-now', async (req, res) => {
  try {
    const today = new Date();
    const weekStart = format(startOfWeek(today), 'yyyy-MM-dd');
    const weekEnd = format(endOfWeek(today), 'yyyy-MM-dd');
    const report = await generateWeeklyReport(weekStart, weekEnd);
    res.status(201).json({ weekStart, weekEnd, report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao gerar relatório: ' + err.message });
  }
});

// Configurações do relatório automático
router.get('/settings/current', (req, res) => {
  res.json(db.prepare('SELECT * FROM report_settings WHERE id = 1').get());
});

router.put('/settings/current', (req, res) => {
  const { enabled, day_of_week, time, frequency } = req.body;
  db.prepare(`
    UPDATE report_settings SET
      enabled = COALESCE(?, enabled),
      day_of_week = COALESCE(?, day_of_week),
      time = COALESCE(?, time),
      frequency = COALESCE(?, frequency)
    WHERE id = 1
  `).run(enabled, day_of_week, time, frequency);

  scheduleFromSettings();
  res.json(db.prepare('SELECT * FROM report_settings WHERE id = 1').get());
});

module.exports = router;
