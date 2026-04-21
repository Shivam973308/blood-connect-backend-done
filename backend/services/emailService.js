/**
 * services/emailService.js — BloodConnect v3
 *
 * Email provider priority (auto-detected from .env):
 *
 *  1. Brevo  (recommended — 300 free emails/day, no credit card needed)
 *            Sign up: https://app.brevo.com
 *            Get SMTP key: Settings → SMTP & API → SMTP tab → Generate SMTP key
 *            Set: BREVO_SMTP_USER + BREVO_SMTP_PASS in .env
 *
 *  2. SMTP   (any provider — Gmail, Outlook, Zoho, Yahoo, SendGrid…)
 *            Set: SMTP_HOST + SMTP_PORT + SMTP_USER + SMTP_PASS in .env
 *            Gmail hits ~500/day personal limit; avoid for bulk sends
 *
 *  3. Ethereal (zero config — free demo mode, emails NOT delivered)
 *            No .env needed. Preview emails at https://ethereal.email/messages
 *            Great for college demo / viva presentation
 */

const nodemailer = require('nodemailer');

// Brevo SMTP settings (these never change — only credentials vary per account)
const BREVO_HOST = 'smtp-relay.brevo.com';
const BREVO_PORT = 587;

let transporter     = null;
let transporterProm = null; // singleton promise — prevents race conditions

async function getTransporter() {
  if (transporter)     return transporter;
  if (transporterProm) return transporterProm;

  transporterProm = (async () => {

    // ── 1. Brevo ─────────────────────────────────────────────────────────────
    if (process.env.BREVO_SMTP_USER && process.env.BREVO_SMTP_PASS) {
      transporter = nodemailer.createTransport({
        host:   BREVO_HOST,
        port:   BREVO_PORT,
        secure: false,
        auth: {
          user: process.env.BREVO_SMTP_USER,
          pass: process.env.BREVO_SMTP_PASS,
        },
      });
      console.log('📧 Email provider: Brevo (300 free/day)');

    // ── 2. Generic SMTP (Gmail, Outlook, etc.) ────────────────────────────────
    } else if (process.env.SMTP_HOST) {
      transporter = nodemailer.createTransport({
        host:   process.env.SMTP_HOST,
        port:   parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
        tls: { rejectUnauthorized: false },
      });
      console.log('📧 Email provider: SMTP (' + process.env.SMTP_HOST + ')');

    // ── 3. Ethereal (free demo — no real delivery) ────────────────────────────
    } else {
      try {
        const acct = await nodemailer.createTestAccount();
        transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: { user: acct.user, pass: acct.pass },
        });
        console.log('\n📧 Email provider: Ethereal (demo mode — emails not delivered)');
        console.log('   Preview sent emails at: https://ethereal.email/messages');
        console.log('   Account: ' + acct.user + '\n');
      } catch (err) {
        console.warn('⚠️  Email completely disabled (' + err.message + ')');
        // No-op: app keeps working, emails silently skipped
        transporter = { sendMail: async () => ({ messageId: 'noop', disabled: true }) };
      }
    }

    transporterProm = null;
    return transporter;
  })();

  return transporterProm;
}

function fromAddress() {
  return process.env.MAIL_FROM || '"BloodConnect" <noreply@bloodconnect.local>';
}

// ── HTML Templates ────────────────────────────────────────────────────────────

function donorAlertHTML(request, isEmergency) {
  const bannerBg    = isEmergency ? '#DC2626' : '#D97706';
  const bannerLabel = isEmergency ? '🚨 EMERGENCY BLOOD REQUEST' : '⚠️ URGENT BLOOD REQUEST';
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:580px;margin:32px auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 28px rgba(0,0,0,.10);">

  <!-- Header -->
  <div style="background:linear-gradient(135deg,#C8102E 0%,#7F0019 100%);padding:30px 36px;text-align:center;">
    <div style="font-size:42px;line-height:1;margin-bottom:8px;">🩸</div>
    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:700;letter-spacing:.4px;">BloodConnect</h1>
    <p style="margin:5px 0 0;color:rgba(255,255,255,.75);font-size:13px;">Blood Donation Management System</p>
  </div>

  <!-- Urgency banner -->
  <div style="background:${bannerBg};padding:11px 36px;text-align:center;">
    <span style="color:#fff;font-weight:700;font-size:14px;letter-spacing:.6px;">${bannerLabel}</span>
  </div>

  <!-- Body -->
  <div style="padding:30px 36px;">
    <p style="color:#374151;font-size:15px;margin:0 0 20px;line-height:1.6;">
      Dear Donor,<br/><br/>
      A patient urgently needs blood. <strong>You are a compatible donor</strong> in our system.
      Please review the details below and consider helping.
    </p>

    <!-- Details table -->
    <div style="border:1px solid #FCA5A5;border-radius:10px;overflow:hidden;margin-bottom:22px;">
      <div style="background:#FFF5F5;padding:12px 18px;border-bottom:1px solid #FEE2E2;">
        <span style="font-weight:700;color:#C8102E;font-size:13px;text-transform:uppercase;letter-spacing:.5px;">Patient Details</span>
      </div>
      <table style="width:100%;border-collapse:collapse;background:#fff;">
        <tr style="border-bottom:1px solid #FEE2E2;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;width:130px;white-space:nowrap;">Patient Name</td>
          <td style="padding:10px 18px;font-weight:600;color:#111827;font-size:14px;">${request.patient_name}</td>
        </tr>
        <tr style="border-bottom:1px solid #FEE2E2;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">Blood Group</td>
          <td style="padding:10px 18px;">
            <span style="background:#C8102E;color:#fff;padding:3px 12px;border-radius:5px;font-weight:700;font-size:13px;">${request.blood_group}</span>
          </td>
        </tr>
        <tr style="border-bottom:1px solid #FEE2E2;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">Hospital</td>
          <td style="padding:10px 18px;color:#111827;font-size:14px;">${request.hospital}</td>
        </tr>
        <tr style="border-bottom:1px solid #FEE2E2;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">City</td>
          <td style="padding:10px 18px;color:#111827;font-size:14px;">${request.city}</td>
        </tr>
        <tr style="border-bottom:1px solid #FEE2E2;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">Units Needed</td>
          <td style="padding:10px 18px;color:#111827;font-size:14px;">${request.units} unit(s)</td>
        </tr>
        <tr>
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">Contact</td>
          <td style="padding:10px 18px;">
            <a href="tel:${request.phone}" style="color:#C8102E;font-weight:700;font-size:14px;text-decoration:none;">${request.phone}</a>
          </td>
        </tr>
      </table>
    </div>

    ${isEmergency
      ? '<p style="color:#DC2626;font-weight:700;font-size:14px;margin:0;padding:12px 16px;background:#FEF2F2;border-radius:8px;border-left:4px solid #DC2626;">⚡ This is an emergency — please respond immediately!</p>'
      : '<p style="color:#6B7280;font-size:13px;margin:0;">Please contact the hospital or the number above if you are able to donate. Your help can save a life. 🙏</p>'
    }
  </div>

  <!-- Footer -->
  <div style="background:#F9FAFB;padding:16px 36px;border-top:1px solid #E5E7EB;text-align:center;">
    <p style="margin:0;color:#9CA3AF;font-size:12px;">BloodConnect v3 &mdash; College Demo Project | Do not reply to this email</p>
  </div>
</div>
</body></html>`;
}

function acceptNotificationHTML(request, donor) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:580px;margin:32px auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 4px 28px rgba(0,0,0,.10);">

  <!-- Header -->
  <div style="background:linear-gradient(135deg,#16a34a 0%,#15803d 100%);padding:30px 36px;text-align:center;">
    <div style="font-size:42px;line-height:1;margin-bottom:8px;">✅</div>
    <h1 style="margin:0;color:#fff;font-size:22px;font-weight:700;">Donor Found!</h1>
    <p style="margin:5px 0 0;color:rgba(255,255,255,.8);font-size:13px;">A donor has accepted your blood request</p>
  </div>

  <!-- Body -->
  <div style="padding:30px 36px;">
    <p style="color:#374151;font-size:15px;margin:0 0 20px;line-height:1.6;">
      Great news! A donor has agreed to help <strong>${request.patient_name}</strong>.
      Please contact them as soon as possible to coordinate the donation.
    </p>

    <!-- Donor details -->
    <div style="border:1px solid #86EFAC;border-radius:10px;overflow:hidden;margin-bottom:22px;">
      <div style="background:#16a34a;padding:12px 18px;">
        <span style="color:#fff;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.5px;">Donor Details</span>
      </div>
      <table style="width:100%;border-collapse:collapse;background:#fff;">
        <tr style="border-bottom:1px solid #D1FAE5;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;width:130px;">Name</td>
          <td style="padding:10px 18px;font-weight:600;color:#111827;font-size:14px;">${donor.name}</td>
        </tr>
        <tr style="border-bottom:1px solid #D1FAE5;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">Blood Group</td>
          <td style="padding:10px 18px;">
            <span style="background:#16a34a;color:#fff;padding:3px 12px;border-radius:5px;font-weight:700;font-size:13px;">${donor.blood_group || request.blood_group}</span>
          </td>
        </tr>
        <tr style="border-bottom:1px solid #D1FAE5;">
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">Phone</td>
          <td style="padding:10px 18px;">
            <a href="tel:${donor.phone}" style="color:#16a34a;font-weight:700;font-size:14px;text-decoration:none;">${donor.phone || 'Check the app'}</a>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 18px;color:#6B7280;font-size:13px;">City</td>
          <td style="padding:10px 18px;color:#111827;font-size:14px;">${donor.city || '—'}</td>
        </tr>
      </table>
    </div>

    <p style="color:#6B7280;font-size:13px;margin:0;">Wishing <strong>${request.patient_name}</strong> a speedy recovery. Thank you for using BloodConnect. 🙏</p>
  </div>

  <!-- Footer -->
  <div style="background:#F9FAFB;padding:16px 36px;border-top:1px solid #E5E7EB;text-align:center;">
    <p style="margin:0;color:#9CA3AF;font-size:12px;">BloodConnect v3 &mdash; College Demo Project | Do not reply to this email</p>
  </div>
</div>
</body></html>`;
}

// ── Public functions ──────────────────────────────────────────────────────────

/**
 * Send blood request alert emails to all matching donors.
 * Skips donors without valid emails. Never throws.
 */
async function notifyDonors(donors, request, isEmergency = false) {
  const targets = (donors || []).filter(d => d.email && d.email.includes('@'));

  if (targets.length === 0) {
    console.log('ℹ️  notifyDonors: no donors with email — skipping');
    return { sent: 0, total: donors.length };
  }

  let t;
  try {
    t = await getTransporter();
  } catch (err) {
    console.error('❌ getTransporter failed:', err.message);
    return { sent: 0, total: targets.length };
  }

  const subject = isEmergency
    ? `🚨 EMERGENCY: ${request.blood_group} Blood Needed in ${request.city}`
    : `🩸 Blood Request: ${request.blood_group} needed at ${request.hospital}, ${request.city}`;

  const html = donorAlertHTML(request, isEmergency);
  let sent = 0;

  for (const donor of targets) {
    try {
      const info = await t.sendMail({
        from:    fromAddress(),
        to:      donor.email,
        subject,
        html,
      });

      // Ethereal gives a preview URL; real providers give a message ID
      const preview = typeof nodemailer.getTestMessageUrl === 'function'
        ? nodemailer.getTestMessageUrl(info)
        : null;

      if (preview) {
        console.log(`📧 [Ethereal] → ${donor.name} <${donor.email}>`);
        console.log(`   Preview: ${preview}`);
      } else {
        console.log(`📧 [Sent] → ${donor.name} <${donor.email}> | msgId: ${info.messageId || info.id || '—'}`);
      }
      sent++;
    } catch (err) {
      console.error(`❌ Email failed for <${donor.email}>: ${err.message}`);
    }
  }

  console.log(`📬 notifyDonors complete: ${sent}/${targets.length} sent`);
  return { sent, total: targets.length };
}

/**
 * Notify the receiver when a donor accepts their blood request.
 * Never throws.
 */
async function notifyReceiverOnAccept(receiverEmail, request, donor) {
  if (!receiverEmail || !receiverEmail.includes('@')) return;

  let t;
  try {
    t = await getTransporter();
  } catch (err) {
    console.error('❌ getTransporter failed:', err.message);
    return;
  }

  const subject = `✅ A donor accepted your blood request for ${request.patient_name}`;
  const html    = acceptNotificationHTML(request, donor);

  try {
    const info = await t.sendMail({ from: fromAddress(), to: receiverEmail, subject, html });
    const preview = typeof nodemailer.getTestMessageUrl === 'function'
      ? nodemailer.getTestMessageUrl(info)
      : null;
    if (preview) {
      console.log(`📧 [Ethereal] Receiver notified <${receiverEmail}>\n   Preview: ${preview}`);
    } else {
      console.log(`📧 [Sent] Receiver notified <${receiverEmail}>`);
    }
  } catch (err) {
    console.error('❌ Receiver accept-notification failed:', err.message);
  }
}

module.exports = { notifyDonors, notifyReceiverOnAccept };
