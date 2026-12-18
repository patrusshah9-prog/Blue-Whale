import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

/**
 * Outgoing mail for the Blue Whale Casino account emails
 * (signup verification + password reset).
 *
 * Mail is sent through the Hostinger business mailbox
 * admin@bluewhaleslots.com via smtp.hostinger.com:465 (SSL).
 *
 * Required env vars (server-only — SMTP_PASS must never be NEXT_PUBLIC_):
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM (optional)
 */

let cachedTransporter: Transporter | null = null;

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function getTransporter(): Transporter | null {
  if (!isSmtpConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  const port = Number(process.env.SMTP_PORT || 465);
  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER as string,
      pass: process.env.SMTP_PASS as string,
    },
  });
  return cachedTransporter;
}

/**
 * Normalise the MAIL_FROM value. Hosting dashboards often store the value with
 * the surrounding double quotes included ("Blue Whale Casino <admin@…>"),
 * which nodemailer would mis-parse into a broken address, so strip them.
 */
export function getMailFrom(): string {
  const raw = (process.env.MAIL_FROM || "").trim();
  const fallbackAddr = (process.env.SMTP_USER || "admin@bluewhaleslots.com").trim();

  if (!raw) return `"Blue Whale Casino" <${fallbackAddr}>`;

  // Pull out the address, wrapped in <> when present, otherwise bare.
  const angled = raw.match(/<\s*([^<>\s]+@[^<>\s]+)\s*>/);
  const bare = raw.match(/([^\s<>"']+@[^\s<>"']+)/);
  const addr = (angled?.[1] || bare?.[1] || fallbackAddr).replace(/[>"'\s]+$/g, "");

  // Everything that is not the address is the display name; strip stray
  // quotes/backslashes that hosting dashboards tend to wrap around it.
  const nameRaw = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/["'\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // If MAIL_FROM was only an address, there is no display name to reuse.
  const name = nameRaw.includes("@") ? "" : nameRaw;

  return name ? `"${name}" <${addr}>` : addr;
}

export function getSupportEmail(): string {
  return process.env.SMTP_USER || "admin@bluewhaleslots.com";
}
