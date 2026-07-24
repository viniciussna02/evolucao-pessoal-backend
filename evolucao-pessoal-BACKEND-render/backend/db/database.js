const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Em produção (Render), aponte DB_PATH para o disco persistente, ex: /var/data/app.db
// Em desenvolvimento local, usa o arquivo dentro da própria pasta db/
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'app.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

// garante que a pasta de destino existe (necessário quando DB_PATH aponta pra um disco montado)
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Aplica o schema (idempotente, usa IF NOT EXISTS / OR IGNORE)
const schema = fs.readFileSync(SCHEMA_PATH, 'utf-8');
db.exec(schema);

module.exports = db;
