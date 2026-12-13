-- YaguaSpoof — Postgres schema (transferencias + tickets)
-- Pegar en el SQL Editor de Neon / Vercel Postgres / Supabase,
-- o dejar que Prisma lo haga con: npx prisma db push

CREATE TABLE IF NOT EXISTS "User" (
  "id"           SERIAL PRIMARY KEY,
  "email"        TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "role"         TEXT NOT NULL DEFAULT 'user',
  "lastHwid"     TEXT,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'user';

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
  "code"          TEXT UNIQUE,
  "userId"        INTEGER NOT NULL,
  "plan"          TEXT NOT NULL,
  "days"          INTEGER NOT NULL,
  "amount"        INTEGER NOT NULL,
  "currency"      TEXT NOT NULL,
  "status"        TEXT NOT NULL DEFAULT 'pending_transfer',
  "method"        TEXT NOT NULL DEFAULT 'transfer',
  "note"          TEXT,
  "stripeSession" TEXT,
  "hwid"          TEXT,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt"    TIMESTAMP(3),
  CONSTRAINT "Order_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Order_userId_createdAt_idx"
  ON "Order"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "Order_status_createdAt_idx"
  ON "Order"("status", "createdAt");

CREATE TABLE IF NOT EXISTS "Ticket" (
  "id"          SERIAL PRIMARY KEY,
  "userId"      INTEGER NOT NULL,
  "orderId"     INTEGER,
  "subject"     TEXT NOT NULL,
  "message"     TEXT NOT NULL,
  "status"      TEXT NOT NULL DEFAULT 'open',
  "receipt"     BYTEA,
  "receiptName" TEXT,
  "receiptType" TEXT,
  "adminNote"   TEXT,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Ticket_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Ticket_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "Ticket_status_createdAt_idx"
  ON "Ticket"("status", "createdAt");

-- Migración desde la versión con Stripe (si ya existían Order/User):
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "code" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "method" TEXT NOT NULL DEFAULT 'transfer';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "note" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "Order_code_key" ON "Order"("code");
