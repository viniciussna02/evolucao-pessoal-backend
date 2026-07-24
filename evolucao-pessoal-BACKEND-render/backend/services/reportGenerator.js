const db = require('../db/database');
const { askClaude } = require('./aiClient');
const { format, subDays } = require('date-fns');

function getWeekData(weekStart, weekEnd) {
  const weights = db.prepare('SELECT * FROM weight_logs WHERE date BETWEEN ? AND ? ORDER BY date').all(weekStart, weekEnd);
  const workouts = db.prepare('SELECT * FROM workouts WHERE date BETWEEN ? AND ? ORDER BY date').all(weekStart, weekEnd);
  const water = db.prepare('SELECT * FROM water_logs WHERE date BETWEEN ? AND ? ORDER BY date').all(weekStart, weekEnd);
  const mood = db.prepare('SELECT * FROM mood_logs WHERE date BETWEEN ? AND ? ORDER BY date').all(weekStart, weekEnd);
  const meals = db.prepare('SELECT * FROM meals WHERE date BETWEEN ? AND ? ORDER BY date').all(weekStart, weekEnd);
  const journal = db.prepare('SELECT * FROM journal_entries WHERE date BETWEEN ? AND ? ORDER BY date').all(weekStart, weekEnd);
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  const activeGoals = db.prepare("SELECT * FROM goals WHERE status = 'active'").all();
  return { weights, workouts, water, mood, meals, journal, profile, activeGoals };
}

function getPreviousWeekSummary(weekStart) {
  const prevEnd = format(subDays(new Date(weekStart), 1), 'yyyy-MM-dd');
  const prevStart = format(subDays(new Date(weekStart), 7), 'yyyy-MM-dd');
  const row = db.prepare('SELECT content_json FROM weekly_reports WHERE week_start = ? AND week_end = ?').get(prevStart, prevEnd);
  return row ? JSON.parse(row.content_json) : null;
}

async function generateWeeklyReport(weekStart, weekEnd) {
  const data = getWeekData(weekStart, weekEnd);
  const previous = getPreviousWeekSummary(weekStart);

  const prompt = `Gere um relatório semanal de evolução pessoal com base EXCLUSIVAMENTE nos dados abaixo.
Período: ${weekStart} a ${weekEnd}.

Dados da semana:
${JSON.stringify(data, null, 2)}

Relatório da semana anterior (se houver, para comparação):
${previous ? JSON.stringify(previous, null, 2) : 'Não há relatório da semana anterior.'}

Responda APENAS com um JSON válido, sem texto fora do JSON, seguindo este formato:
{
  "summary": { "weightStart": number|null, "weightEnd": number|null, "weightChange": number|null, "workoutsPlanned": number, "workoutsCompleted": number, "avgWaterMl": number, "daysWaterGoalMet": number, "daysMealsLogged": number, "daysOffPlan": number, "avgMood": number|null, "daysJournaled": number },
  "workoutAnalysis": "string",
  "nutritionAnalysis": "string",
  "hydrationAnalysis": "string",
  "moodAnalysis": "string",
  "weightAnalysis": "string",
  "comparisonToPreviousWeek": "string",
  "positives": ["string", "string"],
  "improvements": ["string", "string"],
  "nextWeekGoals": ["string", "string", "string"],
  "finalMessage": "string (mensagem final acolhedora, focada em consistência, não em perfeição)"
}`;

  const raw = await askClaude({
    system: 'Você é uma IA de acompanhamento pessoal de saúde e rotina. Seja precisa, acolhedora e nunca dê diagnósticos médicos ou psicológicos.',
    messages: [{ role: 'user', content: prompt }],
    maxTokens: 2000,
  });

  const cleaned = raw.replace(/```json|```/g, '').trim();
  const report = JSON.parse(cleaned);

  db.prepare(`
    INSERT INTO weekly_reports (week_start, week_end, content_json) VALUES (?, ?, ?)
    ON CONFLICT(week_start, week_end) DO UPDATE SET content_json = ?, generated_at = datetime('now')
  `).run(weekStart, weekEnd, JSON.stringify(report), JSON.stringify(report));

  return report;
}

module.exports = { generateWeeklyReport };
