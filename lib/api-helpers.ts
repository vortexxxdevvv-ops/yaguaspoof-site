import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@prisma/client";
import { prisma } from "./db";
import { sessionFromRequest } from "./auth";

export async function currentUser(req: NextRequest): Promise<User | null> {
  const session = sessionFromRequest(req);
  if (!session) return null;
  return prisma.user.findUnique({ where: { id: session.sub } });
}

export function publicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: Math.floor(user.createdAt.getTime() / 1000),
  };
}

export function fail(message: string, status = 400, code?: string) {
  return NextResponse.json({ error: message, code }, { status });
}

export async function readJson<T>(req: NextRequest): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}
