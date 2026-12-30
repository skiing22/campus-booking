import { config } from '../config.js';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

/** Emails the tests can look at. Empty outside tests. */
export const testOutbox = [];

// On your own computer, emails are printed in the terminal instead of sent.
export const emailIsOn = Boolean(config.brevoApiKey) || !config.isProduction;

/**
 * Sends one email over HTTPS. Render's free plan blocks the usual email (SMTP)
 * ports, so this calls the email service's web API instead.
 */
export async function sendEmail({ to, subject, html, text }) {
  if (config.isTest) {
    testOutbox.push({ to: to.email, subject, html, text });
    return;
  }
  if (!config.brevoApiKey) {
    if (!config.isProduction) console.log(`\n--- Email to ${to.email}: ${subject}\n${text}\n---\n`);
    return;
  }
  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': config.brevoApiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Campus Facility Booking', email: config.emailFrom },
      to: [{ email: to.email, name: to.name }],
      subject,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Brevo answered ${res.status}: ${await res.text()}`);
}
