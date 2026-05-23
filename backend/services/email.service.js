const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT),
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

/**
 * Sends an approval email to the newly created user with their temp password.
 */
async function sendApprovalEmail({ to, fullName, role, tempPassword }) {
  await transporter.sendMail({
    from: `"Smart Rails" <${process.env.MAIL_FROM}>`,
    to,
    subject: '✅ Your Smart Rails Access Has Been Approved',
    html: `
      <div style="font-family: Inter, sans-serif; background:#0f1117; color:#e8eaf0; padding:40px; max-width:520px; margin:0 auto; border-radius:16px;">
        <div style="text-align:center; margin-bottom:28px;">
          <div style="display:inline-block; background:#1e2d4d; border-radius:12px; padding:14px; font-size:32px;">🚆</div>
          <h1 style="margin:16px 0 4px; font-size:22px;">Welcome to Smart Rails</h1>
          <p style="color:#6b7280; margin:0;">Station Operations Dashboard</p>
        </div>

        <p style="font-size:15px; line-height:1.6;">Hi <strong>${fullName}</strong>,</p>
        <p style="font-size:14px; color:#9ca3af; line-height:1.6;">
          Your access request has been <strong style="color:#6ee7b7;">approved</strong>! 
          Your account has been created with the role of <strong style="color:#a5b4fc;">${role}</strong>.
        </p>

        <div style="background:#161b27; border:1px solid #1e2538; border-radius:12px; padding:24px; margin:24px 0; text-align:center;">
          <p style="margin:0 0 8px; font-size:12px; color:#6b7280; text-transform:uppercase; letter-spacing:1px;">Your Temporary Password</p>
          <div style="font-size:24px; font-weight:700; letter-spacing:4px; color:#a5b4fc; font-family:monospace;">${tempPassword}</div>
        </div>

        <p style="font-size:13px; color:#6b7280; line-height:1.6;">
          ⚠️ This is a temporary password. Please log in and change it immediately.
        </p>

        <a href="http://localhost:5500/login.html"
           style="display:block; text-align:center; background:linear-gradient(135deg,#5b7fff,#3d5ce5); color:#fff; text-decoration:none; padding:14px; border-radius:10px; font-weight:600; font-size:14px; margin-top:24px;">
          Sign In Now →
        </a>

        <p style="font-size:11px; color:#374151; text-align:center; margin-top:24px;">
          Smart Rails · Station Operations Platform
        </p>
      </div>
    `
  });
}

module.exports = { sendApprovalEmail, sendResetEmail };

/**
 * Sends a password reset link to the user.
 */
async function sendResetEmail({ to, resetUrl }) {
  await transporter.sendMail({
    from: `"Smart Rails" <${process.env.MAIL_FROM}>`,
    to,
    subject: '🔑 Reset Your Smart Rails Password',
    html: `
      <div style="font-family:Inter,sans-serif;background:#0f1117;color:#e8eaf0;padding:40px;max-width:520px;margin:0 auto;border-radius:16px;">
        <div style="text-align:center;margin-bottom:28px;">
          <div style="display:inline-block;background:#1e2d4d;border-radius:12px;padding:14px;font-size:32px;">🔑</div>
          <h1 style="margin:16px 0 4px;font-size:22px;">Reset Your Password</h1>
          <p style="color:#6b7280;margin:0;">Smart Rails · Station Operations</p>
        </div>

        <p style="font-size:14px;color:#9ca3af;line-height:1.6;">
          We received a request to reset your password. Click the button below — this link expires in <strong style="color:#e8eaf0;">1 hour</strong>.
        </p>

        <a href="${resetUrl}"
           style="display:block;text-align:center;background:linear-gradient(135deg,#5b7fff,#3d5ce5);color:#fff;text-decoration:none;padding:14px;border-radius:10px;font-weight:600;font-size:14px;margin:24px 0;">
          Reset My Password →
        </a>

        <p style="font-size:12px;color:#374151;line-height:1.6;">
          If you didn't request this, you can safely ignore this email. Your password won't change.
        </p>

        <div style="border-top:1px solid #1e2538;margin-top:24px;padding-top:16px;">
          <p style="font-size:11px;color:#374151;word-break:break-all;">Or paste this link: ${resetUrl}</p>
        </div>
      </div>
    `
  });
}

module.exports = { sendApprovalEmail, sendResetEmail };
