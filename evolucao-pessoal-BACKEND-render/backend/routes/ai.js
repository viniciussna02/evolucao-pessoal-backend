const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { askClaude } = require('../services/aiClient');
const { buildSystemPrompt } = require('../services/contextBuilder');
const { parseAndPersist } = require('../services/nlpParser');

// Histórico de conversa (para exibir a tela de chat)
router.get('/conversations', (req, res) => {
  const rows = db.prepare('SELECT * FROM ai_conversations ORDER BY created_at ASC').all();
  res.json(rows);
});

// Enviar mensagem para a IA
router.post('/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'message é obrigatório' });

  try {
    db.prepare("INSERT INTO ai_conversations (role, message) VALUES ('user', ?)").run(message);

    const systemPrompt = buildSystemPrompt();
    // últimas 20 mensagens da conversa para dar continuidade ao chat
    const history = db.prepare('SELECT role, message FROM ai_conversations ORDER BY created_at DESC LIMIT 20').all().reverse();

    const reply = await askClaude({
      system: systemPrompt,
      messages: history.map(h => ({ role: h.role, content: h.message })),
      maxTokens: 1200,
    });

    db.prepare("INSERT INTO ai_conversations (role, message) VALUES ('assistant', ?)").run(reply);
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao consultar a IA: ' + err.message });
  }
});

// Registrar dia via texto livre (diário → estruturado)
router.post('/journal-parse', async (req, res) => {
  const { date, text } = req.body;
  if (!date || !text) return res.status(400).json({ error: 'date e text são obrigatórios' });
  try {
    const parsed = await parseAndPersist(date, text);
    res.status(201).json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao interpretar o texto: ' + err.message });
  }
});

// Memória consolidada da IA (visualizar/editar/excluir)
router.get('/memory', (req, res) => {
  res.json(db.prepare('SELECT * FROM ai_memory ORDER BY key').all());
});

router.put('/memory/:key', (req, res) => {
  const { value } = req.body;
  db.prepare(`
    INSERT INTO ai_memory (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = datetime('now')
  `).run(req.params.key, value, value);
  res.json(db.prepare('SELECT * FROM ai_memory WHERE key = ?').get(req.params.key));
});

router.delete('/memory/:key', (req, res) => {
  db.prepare('DELETE FROM ai_memory WHERE key = ?').run(req.params.key);
  res.status(204).end();
});

router.delete('/conversations', (req, res) => {
  db.prepare('DELETE FROM ai_conversations').run();
  res.status(204).end();
});

module.exports = router;
