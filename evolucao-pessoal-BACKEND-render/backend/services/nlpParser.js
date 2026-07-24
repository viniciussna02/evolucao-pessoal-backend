const { askClaudeForJSON } = require('./aiClient');
const db = require('../db/database');

const SYSTEM_PROMPT = `Você recebe um texto livre que o usuário escreveu sobre o seu dia (como um diário).
Extraia as informações e devolva APENAS um objeto JSON válido, sem nenhum texto antes ou depois, sem markdown, seguindo exatamente este formato:

{
  "mood": "muito_bem" | "bem" | "normal" | "triste" | "muito_triste" | null,
  "mood_note": "string curta explicando o motivo, ou null",
  "workout_done": true | false | null,
  "workout_reason_if_not_done": "string ou null",
  "meals": {
    "cafe": "string ou null",
    "almoco": "string ou null",
    "lanche": "string ou null",
    "jantar": "string ou null",
    "ceia": "string ou null"
  },
  "off_plan_eating": true | false | null,
  "water_liters_approx": number | null,
  "summary": "resumo objetivo de 1-2 frases do dia, sem alterar o significado do que foi escrito"
}

Não invente informações que não estejam no texto. Se algo não for mencionado, use null.`;

async function parseJournalText(text) {
  return askClaudeForJSON({
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: text }],
  });
}

const moodMap = { muito_bem: 5, bem: 4, normal: 3, triste: 2, muito_triste: 1 };

/**
 * Interpreta o texto e já persiste os registros estruturados no banco,
 * mantendo o texto original salvo no diário (journal_entries).
 */
async function parseAndPersist(date, text) {
  const parsed = await parseJournalText(text);

  db.prepare(`
    INSERT INTO journal_entries (date, text) VALUES (?, ?)
    ON CONFLICT(date) DO UPDATE SET text = ?, updated_at = datetime('now')
  `).run(date, text, text);

  if (parsed.mood && moodMap[parsed.mood]) {
    db.prepare(`
      INSERT INTO mood_logs (date, mood, note) VALUES (?, ?, ?)
      ON CONFLICT(date) DO UPDATE SET mood = ?, note = ?
    `).run(date, moodMap[parsed.mood], parsed.mood_note, moodMap[parsed.mood], parsed.mood_note);
  }

  if (parsed.workout_done === false) {
    db.prepare(`
      INSERT INTO workouts (date, workout_type, planned, completed, notes)
      VALUES (?, 'Não especificado', 1, 0, ?)
    `).run(date, parsed.workout_reason_if_not_done || null);
  }

  const mealTypes = { cafe: 'cafe', almoco: 'almoco', lanche: 'lanche', jantar: 'jantar', ceia: 'ceia' };
  for (const [key, mealType] of Object.entries(mealTypes)) {
    const description = parsed.meals?.[key];
    if (description) {
      db.prepare(`
        INSERT INTO meals (date, meal_type, description, off_plan) VALUES (?, ?, ?, ?)
      `).run(date, mealType, description, parsed.off_plan_eating ? 1 : 0);
    }
  }

  if (parsed.water_liters_approx) {
    const ml = Math.round(parsed.water_liters_approx * 1000);
    db.prepare(`
      INSERT INTO water_logs (date, amount_ml) VALUES (?, ?)
      ON CONFLICT(date) DO UPDATE SET amount_ml = ?
    `).run(date, ml, ml);
  }

  return parsed;
}

module.exports = { parseJournalText, parseAndPersist };
