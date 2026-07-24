const db = require('../db/database');
const { subDays, format } = require('date-fns');

/**
 * Monta o contexto que será injetado no system prompt da IA.
 * Estratégia em camadas:
 *  - curto prazo: últimos 30 dias detalhados
 *  - médio prazo: relatórios semanais recentes (já resumidos)
 *  - longo prazo: fatos consolidados em ai_memory
 */
function buildContext() {
  const today = new Date();
  const from = format(subDays(today, 30), 'yyyy-MM-dd');
  const to = format(today, 'yyyy-MM-dd');

  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  const goals = db.prepare("SELECT * FROM goals WHERE status = 'active'").all();
  const weights = db.prepare('SELECT date, weight_kg FROM weight_logs WHERE date BETWEEN ? AND ? ORDER BY date').all(from, to);
  const workouts = db.prepare('SELECT date, workout_type, completed, duration_min FROM workouts WHERE date BETWEEN ? AND ? ORDER BY date').all(from, to);
  const water = db.prepare('SELECT date, amount_ml FROM water_logs WHERE date BETWEEN ? AND ? ORDER BY date').all(from, to);
  const mood = db.prepare('SELECT date, mood, note FROM mood_logs WHERE date BETWEEN ? AND ? ORDER BY date').all(from, to);
  const recentReports = db.prepare('SELECT week_start, week_end, content_json FROM weekly_reports ORDER BY week_start DESC LIMIT 4').all();
  const memoryFacts = db.prepare('SELECT key, value FROM ai_memory').all();

  return {
    profile,
    goals,
    last30days: { weights, workouts, water, mood },
    recentWeeklyReports: recentReports.map(r => ({
      period: `${r.week_start} a ${r.week_end}`,
      summary: JSON.parse(r.content_json).finalMessage || null,
    })),
    consolidatedFacts: Object.fromEntries(memoryFacts.map(f => [f.key, f.value])),
  };
}

function buildSystemPrompt() {
  const ctx = buildContext();
  return `Você é a IA pessoal de acompanhamento de saúde, treino, alimentação e rotina do usuário dentro do aplicativo "Central de Evolução Pessoal".

Regras importantes:
- Baseie suas respostas exclusivamente nos dados fornecidos abaixo. Não invente números.
- Nunca substitua avaliação médica, nutricional ou de educação física profissional — deixe isso claro quando relevante (dor, lesão, restrição alimentar séria).
- Não faça diagnósticos psicológicos. Trate humor como observação, não patologia.
- Seja acolhedor e livre de julgamento: dias ruins fazem parte do processo.
- Priorize consistência sobre perfeição nas suas recomendações.

Dados do usuário (últimos 30 dias + metas + memória consolidada + relatórios semanais recentes):
${JSON.stringify(ctx, null, 2)}
`;
}

module.exports = { buildContext, buildSystemPrompt };
