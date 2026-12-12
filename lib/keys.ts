import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function secret(): Buffer {
  const hex = process.env.LICENSE_SECRET_HEX ?? "";
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error("LICENSE_SECRET_HEX ausente o inválida (64 hex).");
  }
  return Buffer.from(hex, "hex");
}

function b64url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

export function licenseKey(expiresAt: number, plan = "standard") {
  const serial = randomBytes(4).toString("hex");
  const payload = `exp=${expiresAt};sn=${serial};tier=${plan}`;
  const mac = createHmac("sha256", secret()).update(payload).digest().subarray(0, 12);
  return `YGS.${b64url(payload)}.${b64url(mac)}`;
}

export type KeyCheck = {
  valid: boolean;
  expiresAt: number;
  daysLeft: number;
  plan: string;
  error?: string;
};

export function checkLicenseKey(key: string): KeyCheck {
  const clean = key.replace(/\s+/g, "");
  const legacy = clean.startsWith("531.");
  if (!clean.startsWith("YGS.") && !legacy) {
    return { valid: false, expiresAt: 0, daysLeft: 0, plan: "", error: "formato inválido: falta el prefijo YGS." };
  }
  const parts = clean.split(".");
  const payloadB64 = parts[1];
  const macB64 = parts[2];
  if (parts.length !== 3 || !payloadB64 || !macB64) {
    return { valid: false, expiresAt: 0, daysLeft: 0, plan: "", error: "clave incompleta" };
  }
  let payload: string;
  let mac: Buffer;
  let want: Buffer;
  try {
    payload = Buffer.from(payloadB64, "base64url").toString("utf8");
    mac = Buffer.from(macB64, "base64url");
    want = createHmac("sha256", secret()).update(payload).digest().subarray(0, 12);
  } catch {
    return { valid: false, expiresAt: 0, daysLeft: 0, plan: "", error: "clave ilegible" };
  }
  if (mac.length !== want.length || !timingSafeEqual(mac, want)) {
    return { valid: false, expiresAt: 0, daysLeft: 0, plan: "", error: "firma inválida" };
  }
  const match = /(?:^|;)exp=(\d+)/.exec(payload);
  if (!match) return { valid: false, expiresAt: 0, daysLeft: 0, plan: "", error: "contenido inválido" };
  const tier = /(?:^|;)tier=([a-z0-9_-]+)/i.exec(payload)?.[1]?.toLowerCase() ?? "standard";
  const expiresAt = Number(match[1]);
  const left = expiresAt - Math.floor(Date.now() / 1000);
  if (left <= 0) return { valid: false, expiresAt, daysLeft: 0, plan: tier, error: "clave vencida" };
  return { valid: true, expiresAt, daysLeft: Math.ceil(left / 86400), plan: tier };
}
