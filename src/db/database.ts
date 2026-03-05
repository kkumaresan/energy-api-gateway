import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import bcrypt from "bcryptjs";
import { config } from "../config/index.js";

export type Role = "admin" | "plant_manager" | "operator" | "viewer";

export interface User {
  id: number;
  username: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface UserRow extends User {
  password_hash: string;
}

export interface Device {
  machine_id: string;
  factory_id: string;
  machine_type: string;
  rated_power_kw: number;
  collection_mode: string;
  alert_overrides: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    throw new Error("Database not initialized. Call initDb() first.");
  }
  return db;
}

export async function initDb(): Promise<void> {
  const dbPath = config.dbPath;
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  runMigrations();
  await seedAdmin();
}

function runMigrations(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT    NOT NULL UNIQUE,
      email         TEXT    NOT NULL UNIQUE,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'viewer'
                    CHECK(role IN ('admin','plant_manager','operator','viewer')),
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS devices (
      machine_id       TEXT PRIMARY KEY,
      factory_id       TEXT NOT NULL DEFAULT 'factory_01',
      machine_type     TEXT NOT NULL DEFAULT 'unknown',
      rated_power_kw   REAL NOT NULL DEFAULT 0,
      collection_mode  TEXT NOT NULL DEFAULT 'simulator'
                       CHECK(collection_mode IN ('simulator','modbus','opc-ua')),
      alert_overrides  TEXT NOT NULL DEFAULT '{}',
      created_at       TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

async function seedAdmin(): Promise<void> {
  const existing = db
    .prepare("SELECT id FROM users WHERE username = ?")
    .get("admin");
  if (existing) return;

  const hash = await bcrypt.hash(config.adminInitialPassword, 10);
  db.prepare(
    "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)"
  ).run("admin", "admin@energy-platform.local", hash, "admin");
}
