import bcrypt from "bcryptjs";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const jwtSecret = process.env.JWT_SECRET ?? "change-me-please-32-bytes-minimum";

function b64url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function sign(data: string) {
  return createHmac("sha256", jwtSecret).update(data).digest("base64url");
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function mintToken(userId: number, email: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ sub: userId, email, iat: now, exp: now + 60 * 60 * 24 * 30 }),
  );
  const base = `${header}.${payload}`;
  return `${base}.${sign(base)}`;
}

export type Session = { sub: number; email: string; iat: number; exp: number };

export function readToken(token: string): Session | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, mac] = parts;
  const expected = sign(`${header}.${payload}`);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (!session.sub || session.exp < Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionFromRequest(req: NextRequest): Session | null {
  const header = req.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : "";
  return token ? readToken(token) : null;
}
