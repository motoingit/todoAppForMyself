import * as SQLite from 'expo-sqlite';
import { Task, Subtask, Attachment } from '../types';

let dbInitPromise: Promise<SQLite.SQLiteDatabase> | null = null;

// Connect to the database
export const getDBConnection = async () => {
  if (!dbInitPromise) {
    dbInitPromise = SQLite.openDatabaseAsync('tasks.db');
  }
  return await dbInitPromise;
};

// Initialize the database tables
export const initDatabase = async () => {
  try {
    const db = await getDBConnection();
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        tag TEXT NOT NULL,
        priority TEXT NOT NULL,
        dueDate TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        status TEXT NOT NULL,
        urlLink TEXT,
        subtasks TEXT NOT NULL,
        attachments TEXT NOT NULL
      );
    `);
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database', error);
  }
};

// Helper: Delete the entire database (for dev/reset purposes if needed)
export const resetDatabase = async () => {
  try {
    const db = await getDBConnection();
    await db.execAsync('DROP TABLE IF EXISTS tasks;');
    await initDatabase();
  } catch (error) {
    console.error('Error resetting database:', error);
  }
};
