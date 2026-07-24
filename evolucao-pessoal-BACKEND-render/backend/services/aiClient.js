const Anthropic = require('@anthropic-ai/sdk');

if (!process.env.ANTHROPIC_API_KEY) {
  console.warn('[aviso] ANTHROPIC_API_KEY não configurada. Funcionalidades de IA não vão funcionar até você definir essa variável de ambiente.');
}

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = 'claude-sonnet-4-6';

/**
 * Chamada genérica de texto (usada pelo chat e pelo relatório semanal)
 */
async function askClaude({ system, messages, maxTokens = 1500 }) {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages,
  });
  return response.content
    .filter(block => block.type === 'text')
    .map(block => block.text)
    .join('\n');
}

/**
 * Chamada que exige resposta em JSON puro (usada pelo parser de diário livre)
 */
async function askClaudeForJSON({ system, messages, maxTokens = 800 }) {
  const raw = await askClaude({ system, messages, maxTokens });
  const cleaned = raw.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

module.exports = { askClaude, askClaudeForJSON };
