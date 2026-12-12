import nodemailer from "nodemailer";
import type { License } from "@prisma/client";

const smtpUser = process.env.SMTP_USER?.trim() ?? "";
const smtpPass = process.env.SMTP_PASS ?? "";
const from = process.env.MAIL_FROM ?? "YaguaSpoof <noreply@yagua.store>";
const publicUrl = process.env.PUBLIC_URL ?? "https://yagua.store";

const transporter =
  smtpUser && smtpPass
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST ?? "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: Number(process.env.SMTP_PORT ?? 587) === 465,
        auth: { user: smtpUser, pass: smtpPass },
      })
    : null;

export async function sendLicenseEmail(email: string, row: License) {
  const expires = row.expiresAt.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  if (!transporter) {
    console.log(`[mail] SMTP sin configurar. Clave para ${email}: ${row.key}`);
    return { delivered: false, reason: "smtp_not_configured" };
  }

  const html = `
  <div style="background:#041a20;padding:32px;font-family:'Segoe UI',Arial,sans-serif;color:#eafcff">
    <div style="max-width:520px;margin:0 auto;border:1px solid rgba(168,236,246,.16);border-radius:18px;background:#06262c;padding:28px">
      <div style="font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#9ff0e0">YaguaSpoof</div>
      <h1 style="margin:14px 0 6px;font-size:24px;font-weight:600">Tu licencia está lista.</h1>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#c6e8ee">
        Plan <b style="color:#eafcff">${row.planName}</b> · ${row.days} ${row.days === 1 ? "día" : "días"} ·
        vence el ${expires}.
      </p>
      <div style="margin:22px 0;padding:16px;border-radius:12px;background:#02161c;border:1px solid rgba(168,236,246,.14)">
        <div style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#7fa9b0;margin-bottom:8px">Clave de activación</div>
        <code style="font-family:Consolas,monospace;font-size:13px;color:#9ff0e0;word-break:break-all">${row.key}</code>
      </div>
      <p style="margin:0 0 18px;font-size:12px;line-height:1.6;color:#9dbfc7">
        Abrí YaguaSpoof, iniciá sesión y activá la clave en este equipo. Queda vinculada a la cuenta
        y al HWID de la primera activación.
      </p>
      <a href="${publicUrl}" style="display:inline-block;background:#9ff0e0;color:#032027;text-decoration:none;font-weight:600;font-size:13px;padding:11px 18px;border-radius:10px">
        YaguaSpoof
      </a>
    </div>
  </div>`;

  await transporter.sendMail({
    from,
    to: email,
    subject: `YaguaSpoof — clave ${row.planName} (${row.days}d)`,
    text: `Plan ${row.planName} (${row.days} días), vence ${expires}.\nClave: ${row.key}\n`,
    html,
  });

  return { delivered: true };
}
