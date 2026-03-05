import bcrypt from "bcryptjs";
import { getDb, type User, type UserRow, type Role } from "../db/database.js";

export interface TokenPayload {
  sub: number;
  username: string;
  role: Role;
  type: "access" | "refresh";
}

export function findUserByUsername(username: string): UserRow | undefined {
  return getDb()
    .prepare("SELECT * FROM users WHERE username = ?")
    .get(username) as UserRow | undefined;
}

export function findUserById(id: number): User | undefined {
  return getDb()
    .prepare(
      "SELECT id, username, email, role, created_at FROM users WHERE id = ?"
    )
    .get(id) as User | undefined;
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export function listUsers(): User[] {
  return getDb()
    .prepare("SELECT id, username, email, role, created_at FROM users ORDER BY id")
    .all() as User[];
}

export async function createUser(
  username: string,
  email: string,
  password: string,
  role: Role
): Promise<User> {
  const hash = await hashPassword(password);
  const result = getDb()
    .prepare(
      "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)"
    )
    .run(username, email, hash, role);
  return findUserById(result.lastInsertRowid as number)!;
}

export function updateUserRole(id: number, role: Role): boolean {
  const result = getDb()
    .prepare("UPDATE users SET role = ? WHERE id = ?")
    .run(role, id);
  return result.changes > 0;
}

export function deleteUser(id: number): boolean {
  const result = getDb().prepare("DELETE FROM users WHERE id = ?").run(id);
  return result.changes > 0;
}
