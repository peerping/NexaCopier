import nodemailer from 'nodemailer';

export function resolveSmtpConfig(db) {
  const s = db?.settings || {};
  const host = String(s.smtpHost || process.env.SMTP_HOST || '').trim();
  const port = Number(s.smtpPort || process.env.SMTP_PORT || 465);
  const user = String(s.smtpUser || process.env.SMTP_USER || '').trim();
  const pass = String(s.smtpPass || process.env.SMTP_PASS || '').trim();
  const fromEmail = String(s.smtpFromEmail || process.env.SMTP_FROM_EMAIL || user || 'support@nexacopier.com').trim();
  const fromName = String(s.smtpFromName || process.env.SMTP_FROM_NAME || 'NexaCopier').trim();
  const secure = port === 465;

  return { host, port, secure, user, pass, fromEmail, fromName };
}

export function isSmtpConfigured(db) {
  const cfg = resolveSmtpConfig(db);
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

function createTransporter(cfg) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 15000,
  });
}

export async function sendPasswordResetEmail(db, { toEmail, userName, code }) {
  const cfg = resolveSmtpConfig(db);
  if (!cfg.host || !cfg.user || !cfg.pass) {
    throw new Error('SMTP is not configured yet.');
  }

  const transporter = createTransporter(cfg);
  const displayName = userName || 'Trader';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#070B11; padding:32px 16px; color:#F8FAFC;">
      <div style="max-width:520px; margin:0 auto; background:#0D131D; border:1px solid rgba(52,211,153,0.28); border-radius:20px; overflow:hidden;">
        <div style="height:4px; background:linear-gradient(90deg,#10B981,#34D399,#0D9488);"></div>
        <div style="padding:32px 28px;">
          <div style="font-size:20px; font-weight:800; letter-spacing:-0.02em; color:#FFFFFF; margin-bottom:20px;">
            Nexa<span style="color:#34D399;">Copier</span>.com
          </div>
          <h1 style="font-size:22px; font-weight:800; margin:0 0 10px; color:#FFFFFF;">
            Reset Your Password
          </h1>
          <p style="font-size:14px; line-height:1.6; color:#94A3B8; margin:0 0 24px;">
            Hi ${displayName}, we received a request to reset the password for your NexaCopier Cloud Cockpit account. Enter the 6-digit verification code below:
          </p>
          <div style="background:#071214; border:1px solid rgba(52,211,153,0.45); border-radius:14px; padding:20px; text-align:center; margin-bottom:24px;">
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:#6EE7B7; margin-bottom:8px;">
              Verification Code
            </div>
            <div style="font-size:34px; font-weight:900; letter-spacing:0.25em; color:#FFFFFF; font-family:monospace;">
              ${code}
            </div>
            <div style="font-size:12px; color:#94A3B8; margin-top:8px;">
              Expires in 15 minutes
            </div>
          </div>
          <p style="font-size:12px; line-height:1.6; color:#64748B; margin:0;">
            If you didn't request this password reset, you can safely ignore this email—your account remains secure.
          </p>
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
    to: toEmail,
    subject: `${code} is your NexaCopier password reset code`,
    text: `Hi ${displayName},\n\nYour NexaCopier password reset verification code is: ${code}\n\nThis code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.\n\n— NexaCopier.com`,
    html,
  });
}

export async function sendTestSmtpEmail(db, toEmail) {
  const cfg = resolveSmtpConfig(db);
  if (!cfg.host || !cfg.user || !cfg.pass) {
    throw new Error('Please fill in SMTP Host, Username, and Password first and click Save Settings.');
  }

  const transporter = createTransporter(cfg);
  await transporter.sendMail({
    from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
    to: toEmail,
    subject: 'NexaCopier SMTP Test — Forgot Password Email Ready',
    text: 'Success! Your NexaCopier SMTP email configuration is working. Users can now receive 6-digit Forgot Password reset codes automatically.',
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

export async function sendInquiryReplyEmail(db, { toEmail, toName, subject, originalMessage, replyMessage }) {
  const cfg = resolveSmtpConfig(db);
  if (!cfg.host || !cfg.user || !cfg.pass) {
    throw new Error('SMTP is not configured. Please configure SMTP in /admin → Settings first.');
  }

  const transporter = createTransporter(cfg);
  const displayName = toName || 'Trader';
  const cleanSubject = subject ? `Re: ${subject} — NexaCopier Support` : 'Re: Your NexaCopier Inquiry';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#070B11; padding:32px 16px; color:#F8FAFC;">
      <div style="max-width:560px; margin:0 auto; background:#0D131D; border:1px solid rgba(52,211,153,0.28); border-radius:20px; overflow:hidden;">
        <div style="height:4px; background:linear-gradient(90deg,#10B981,#34D399,#0D9488);"></div>
        <div style="padding:30px 28px;">
          <div style="font-size:20px; font-weight:800; letter-spacing:-0.02em; color:#FFFFFF; margin-bottom:18px;">
            Nexa<span style="color:#34D399;">Copier</span>.com <span style="font-size:12px; font-weight:600; color:#6EE7B7; margin-left:6px;">Support</span>
          </div>
          <p style="font-size:14px; color:#CBD5E1; margin:0 0 14px;">Hi ${escapeHtml(displayName)},</p>
          <div style="font-size:14px; line-height:1.65; color:#F8FAFC; background:#071214; border:1px solid rgba(52,211,153,0.25); border-radius:14px; padding:18px; margin-bottom:20px;">
            ${escapeHtml(replyMessage)}
          </div>
          ${
            originalMessage
              ? `<div style="border-left:3px solid rgba(148,163,184,0.35); padding-left:14px; margin-top:18px;">
                   <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#64748B; margin-bottom:6px;">Your original message</div>
                   <div style="font-size:13px; line-height:1.55; color:#94A3B8;">${escapeHtml(originalMessage)}</div>
                 </div>`
              : ''
          }
          <p style="font-size:12px; color:#64748B; margin:24px 0 0; border-top:1px solid rgba(255,255,255,0.08); padding-top:14px;">
            Reply directly to this email if you need any further help.<br/>
            — NexaCopier Cloud Support (<a href="https://nexacopier.com" style="color:#34D399;text-decoration:none;">nexacopier.com</a>)
          </p>
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${cfg.fromName} Support" <${cfg.fromEmail}>`,
    replyTo: cfg.fromEmail,
    to: toEmail,
    subject: cleanSubject,
    text: `Hi ${displayName},\n\n${replyMessage}\n\n---\nYour original message:\n${originalMessage || ''}\n\n— NexaCopier Support (${cfg.fromEmail})`,
    html,
  });

  return { fromEmail: cfg.fromEmail };
}

export async function sendNewInquiryAlertEmail(db, inquiry) {
  const cfg = resolveSmtpConfig(db);
  if (!cfg.host || !cfg.user || !cfg.pass) return;
  const adminTarget = String(db?.settings?.supportEmail || cfg.fromEmail || '').trim();
  if (!adminTarget || !adminTarget.includes('@')) return;

  const transporter = createTransporter(cfg);
  await transporter.sendMail({
    from: `"${cfg.fromName} Contact Form" <${cfg.fromEmail}>`,
    replyTo: inquiry.email || cfg.fromEmail,
    to: adminTarget,
    subject: `New Inquiry: ${inquiry.subject || 'General Inquiry'} (${inquiry.name})`,
    text: `New contact message on NexaCopier.com:\n\nName: ${inquiry.name}\nEmail: ${inquiry.email}\nPhone: ${inquiry.phone || 'N/A'}\nSubject: ${inquiry.subject}\n\nMessage:\n${inquiry.message}\n\nReply directly from your Admin Panel: https://nexacopier.com/admin`,
  });
}
