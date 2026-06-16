import nodemailer from 'nodemailer';

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
};

/**
 * Send an email. In dev without SMTP configured, logs to console instead of failing.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.SMTP_USER) {
    console.log(`[email:dev] To: ${to} | ${subject}\n${text || html}`);
    return;
  }
  const t = getTransporter();
  await t.sendMail({
    from: process.env.EMAIL_FROM || 'E-Verse <no-reply@everse.gg>',
    to,
    subject,
    text,
    html,
  });
};

export const emailTemplate = (heading, body, cta) => `
  <div style="font-family:Arial,sans-serif;background:#0b0b14;padding:32px;color:#e5e7eb">
    <div style="max-width:560px;margin:auto;background:#13131f;border:1px solid #2a2a40;border-radius:16px;padding:32px">
      <h1 style="color:#8b5cf6;margin:0 0 16px">E-Verse</h1>
      <h2 style="color:#fff;margin:0 0 12px">${heading}</h2>
      <p style="line-height:1.6;color:#b6b6c8">${body}</p>
      ${cta ? `<a href="${cta.url}" style="display:inline-block;margin-top:20px;background:linear-gradient(90deg,#6366f1,#8b5cf6);color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600">${cta.label}</a>` : ''}
    </div>
  </div>`;

export default sendEmail;
