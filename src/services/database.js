import * as SQLite from 'expo-sqlite';

let db;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('dday.db');
  }
  return db;
}

export async function initDatabase() {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      target_date TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      memo TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'study',
      deadline_date TEXT NOT NULL,
      daily_hours REAL DEFAULT 1.0,
      current_level TEXT DEFAULT '',
      total_progress REAL DEFAULT 0.0,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS daily_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      tasks TEXT DEFAULT '[]',
      status TEXT DEFAULT 'pending',
      FOREIGN KEY (goal_id) REFERENCES goals(id)
    );

    CREATE TABLE IF NOT EXISTS plan_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_id INTEGER NOT NULL,
      adjusted_at TEXT DEFAULT (datetime('now','localtime')),
      reason TEXT DEFAULT '',
      old_plan TEXT DEFAULT '{}',
      new_plan TEXT DEFAULT '{}'
    );
  `);
}

// === Events ===
export async function getEvents() {
  const db = await getDb();
  return db.getAllAsync('SELECT * FROM events ORDER BY target_date ASC');
}

export async function addEvent(event) {
  const db = await getDb();
  const { title, target_date, category = 'general', memo = '' } = event;
  const result = await db.runAsync(
    'INSERT INTO events (title, target_date, category, memo) VALUES (?, ?, ?, ?)',
    [title, target_date, category, memo]
  );
  return result.lastInsertRowId;
}

export async function updateEvent(id, event) {
  const db = await getDb();
  const { title, target_date, category, memo } = event;
  await db.runAsync(
    'UPDATE events SET title=?, target_date=?, category=?, memo=? WHERE id=?',
    [title, target_date, category, memo, id]
  );
}

export async function deleteEvent(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM events WHERE id=?', [id]);
}

// === Goals ===
export async function getGoals() {
  const db = await getDb();
  return db.getAllAsync('SELECT * FROM goals ORDER BY deadline_date ASC');
}

export async function addGoal(goal) {
  const db = await getDb();
  const { title, category = 'study', deadline_date, daily_hours = 1.0, current_level = '' } = goal;
  const result = await db.runAsync(
    'INSERT INTO goals (title, category, deadline_date, daily_hours, current_level) VALUES (?, ?, ?, ?, ?)',
    [title, category, deadline_date, daily_hours, current_level]
  );
  return result.lastInsertRowId;
}

export async function updateGoalProgress(id, progress) {
  const db = await getDb();
  await db.runAsync('UPDATE goals SET total_progress=? WHERE id=?', [progress, id]);
}

export async function deleteGoal(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM daily_plans WHERE goal_id=?', [id]);
  await db.runAsync('DELETE FROM goals WHERE id=?', [id]);
}

// === Daily Plans ===
export async function getDailyPlans(goalId) {
  const db = await getDb();
  return db.getAllAsync('SELECT * FROM daily_plans WHERE goal_id=? ORDER BY date ASC', [goalId]);
}

export async function getTodayPlan(goalId) {
  const db = await getDb();
  const today = new Date().toISOString().split('T')[0];
  return db.getFirstAsync('SELECT * FROM daily_plans WHERE goal_id=? AND date=?', [goalId, today]);
}

export async function saveDailyPlans(goalId, plans) {
  const db = await getDb();
  await db.runAsync('DELETE FROM daily_plans WHERE goal_id=?', [goalId]);
  for (const plan of plans) {
    await db.runAsync(
      'INSERT INTO daily_plans (goal_id, date, tasks, status) VALUES (?, ?, ?, ?)',
      [goalId, plan.date, JSON.stringify(plan.tasks), plan.status || 'pending']
    );
  }
}

export async function updatePlanStatus(id, status) {
  const db = await getDb();
  await db.runAsync('UPDATE daily_plans SET status=? WHERE id=?', [status, id]);
}

export async function updateTasksInPlan(planId, tasks) {
  const db = await getDb();
  await db.runAsync('UPDATE daily_plans SET tasks=? WHERE id=?', [JSON.stringify(tasks), planId]);
}
