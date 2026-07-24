const cron = require('node-cron');
const db = require('../db/database');
const { generateWeeklyReport } = require('./reportGenerator');
const { format, startOfWeek, endOfWeek } = require('date-fns');

let currentTask = null;

function scheduleFromSettings() {
  if (currentTask) currentTask.stop();

  const settings = db.prepare('SELECT * FROM report_settings WHERE id = 1').get();
  if (!settings.enabled) return;

  const [hour, minute] = settings.time.split(':').map(Number);
  // node-cron: min hour * * day-of-week (0-6, 0 = domingo)
  const cronExpr = `${minute} ${hour} * * ${settings.day_of_week}`;

  currentTask = cron.schedule(cronExpr, async () => {
    const today = new Date();
    const weekStart = format(startOfWeek(today), 'yyyy-MM-dd');
    const weekEnd = format(endOfWeek(today), 'yyyy-MM-dd');

    const exists = db.prepare('SELECT id FROM weekly_reports WHERE week_start = ? AND week_end = ?').get(weekStart, weekEnd);
    if (exists) return; // evita duplicado

    try {
      await generateWeeklyReport(weekStart, weekEnd);
      console.log(`[scheduler] Relatório semanal gerado para ${weekStart} - ${weekEnd}`);
    } catch (err) {
      console.error('[scheduler] Erro ao gerar relatório automático:', err.message);
    }
  });

  console.log(`[scheduler] Agendamento ativo: ${cronExpr}`);
}

module.exports = { scheduleFromSettings };
