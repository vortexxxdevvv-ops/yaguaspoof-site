-- YaguaSpoof — Postgres schema
-- Pegar en el SQL Editor de Neon / Vercel Postgres / Supabase,
-- o dejar que Prisma lo haga con: npx prisma db push

CREATE TABLE IF NOT EXISTS "User" (
  "id"           SERIAL PRIMARY KEY,
  "email"        TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "lastHwid"     TEXT,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "License" (
  "id"            SERIAL PRIMARY KEY,
  "key"           TEXT NOT NULL UNIQUE,
  "userId"        INTEGER NOT NULL,
  "plan"          TEXT NOT NULL,
  "planName"      TEXT NOT NULL,
  "days"          INTEGER NOT NULL,
  "issuedAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt"     TIMESTAMP(3) NOT NULL,
  "hwid"          TEXT,
  "stripeSession" TEXT,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "License_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "License_userId_expiresAt_idx"
  ON "License"("userId", "expiresAt");

CREATE TABLE IF NOT EXISTS "Order" (
  "id"            SERIAL PRIMARY KEY,
  "userId"        INTEGER NOT NULL,
  "plan"          TEXT NOT NULL,
  "days"          INTEGER NOT NULL,
  "amount"        INTEGER NOT NULL,
  "currency"      TEXT NOT NULL,
  "status"        TEXT NOT NULL DEFAULT 'pending',
  "stripeSession" TEXT,
  "hwid"          TEXT,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Order_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Order_userId_createdAt_idx"
  ON "Order"("userId", "createdAt");
