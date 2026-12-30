const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);

/**
 * Builds the same message as HTML and as plain text.
 * `rows` is a list of [label, value]. Every value is escaped, because names and
 * purposes are typed by users.
 */
export function buildEmail({ name, message, rows = [], button }) {
  const shown = rows.filter(([, value]) => value);
  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f9fafb;font-family:Arial,sans-serif;color:#1a1a1a">
<div style="max-width:520px;margin:0 auto;padding:24px;background:#ffffff;border:1px solid #e5e5e5;border-radius:12px">
<p style="margin:0 0 20px;font-size:18px;font-weight:bold">Campus Facility Booking</p>
<p>Hi ${escapeHtml(name)},</p>
<p>${escapeHtml(message)}</p>
<table style="width:100%;margin:16px 0;border-collapse:collapse;font-size:14px">
${shown
  .map(
    ([label, value]) =>
      `<tr><td style="padding:6px 12px 6px 0;color:#62626f;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:6px 0">${escapeHtml(value)}</td></tr>`,
  )
  .join('\n')}
</table>
<a href="${escapeHtml(button.url)}" style="display:inline-block;padding:11px 18px;background:#030213;color:#ffffff;border-radius:6px;text-decoration:none;font-size:14px">${escapeHtml(button.label)}</a>
</div></body></html>`;

  const text = [
    `Hi ${name},`,
    message,
    ...shown.map(([label, value]) => `${label}: ${value}`),
    `${button.label}: ${button.url}`,
  ].join('\n');

  return { html, text };
}
