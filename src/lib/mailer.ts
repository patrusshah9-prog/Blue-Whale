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

export function getMailFrom(): string {
  if (process.env.MAIL_FROM && process.env.MAIL_FROM.trim()) {
    return process.env.MAIL_FROM.trim();
  }
  return `"Blue Whale Casino" <${process.env.SMTP_USER}>`;
}

export function getSupportEmail(): string {
  return process.env.SMTP_USER || "admin@bluewhaleslots.com";
}
