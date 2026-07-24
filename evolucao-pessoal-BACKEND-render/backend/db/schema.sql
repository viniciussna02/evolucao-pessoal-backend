-- ============================================
-- Schema: Personal Evolution App
-- Single-user, sem autenticação
-- ============================================

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT,
  height_cm REAL,
  goal_weight_kg REAL,
  main_objective TEXT,           -- ex: "hipertrofia", "emagrecimento"
  water_goal_ml INTEGER DEFAULT 2500,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS weight_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,     -- YYYY-MM-DD
  weight_kg REAL NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS measurements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  abdomen_cm REAL,
  arm_cm REAL,
  chest_cm REAL,
  thigh_cm REAL,
  body_fat_pct REAL,
  photo_path TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  workout_type TEXT,             -- ex: "Costas e Bíceps"
  planned INTEGER DEFAULT 1,     -- 1 = era planejado
  completed INTEGER DEFAULT 0,   -- 1 = realizado
  duration_min INTEGER,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS exercise_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sets INTEGER,
  reps INTEGER,
  load_kg REAL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS meals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  meal_type TEXT NOT NULL,       -- cafe | almoco | lanche | jantar | ceia
  description TEXT NOT NULL,
  off_plan INTEGER DEFAULT 0,    -- comeu besteira?
  binge INTEGER DEFAULT 0,       -- compulsão?
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS water_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,
  amount_ml INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS mood_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,
  mood INTEGER NOT NULL,         -- 1 (muito triste) .. 5 (muito bem)
  note TEXT
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,
  text TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_type TEXT NOT NULL,        -- weight | workout_frequency | water | custom
  description TEXT NOT NULL,
  target_value REAL,
  status TEXT DEFAULT 'active',   -- active | completed | abandoned
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS weekly_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week_start TEXT NOT NULL,
  week_end TEXT NOT NULL,
  content_json TEXT NOT NULL,     -- relatório completo estruturado
  generated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(week_start, week_end)
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,             -- user | assistant
  message TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_memory (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS report_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER DEFAULT 0,
  day_of_week INTEGER DEFAULT 0,  -- 0 = domingo ... 6 = sábado
  time TEXT DEFAULT '20:00',
  frequency TEXT DEFAULT 'weekly'
);

-- Registro inicial padrão (evita nulls no app)
INSERT OR IGNORE INTO profile (id, water_goal_ml) VALUES (1, 2500);
INSERT OR IGNORE INTO report_settings (id) VALUES (1);
