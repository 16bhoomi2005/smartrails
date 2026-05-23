const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const router = express.Router();
const { sendResetEmail } = require('../services/email.service');

module.exports = (db) => {

  // ============================================================
  // POST /api/v1/auth/forgot-password
  // Takes an email, generates a token, sends reset link.
  // Always responds with success — never reveal if email exists.
  // ============================================================
  router.post('/forgot-password', async (req, res) => {
    const { email } = req.body || {};

    if (!email) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_FIELDS', message: 'Email is required.' }
      });
    }

    try {
      // Look up user — silently ignore if not found
      const result = await db.query(
        'SELECT id, email FROM admin_users WHERE email = $1',
        [email]
      );

      if (result.rows.length > 0) {
        const user = result.rows[0];

        // Invalidate any previous unused tokens for this user
        await db.query(
          'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
          [user.id]
        );

        // Generate a cryptographically secure random token
        const token = crypto.randomBytes(48).toString('hex'); // 96-char hex string

        // Store it with a 1-hour expiry
        await db.query(
          `INSERT INTO password_reset_tokens (user_id, token, expires_at)
           VALUES ($1, $2, NOW() + INTERVAL '1 hour')`,
          [user.id, token]
        );

        // Build the reset URL
        const resetUrl = `http://localhost:5500/reset-password.html?token=${token}`;

        // Send the email
        await sendResetEmail({ to: user.email, resetUrl });
        console.log(`✉ Reset link sent to ${user.email}`);
      }

      // Always return the same response regardless of whether email exists
      return res.status(200).json({
        success: true,
        message: 'If that email exists, a reset link has been sent.'
      });

    } catch (err) {
      console.error('Forgot password error:', err.message);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' }
      });
    }
  });

  // ============================================================
  // POST /api/v1/auth/reset-password
  // Validates token + sets new password.
  // ============================================================
  router.post('/reset-password', async (req, res) => {
    const { token, password } = req.body || {};

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_FIELDS', message: 'Token and new password are required.' }
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: { code: 'WEAK_PASSWORD', message: 'Password must be at least 8 characters.' }
      });
    }

    try {
      // Find the token — must be unused and not expired
      const result = await db.query(
        `SELECT prt.id, prt.user_id, prt.expires_at, prt.used_at
         FROM password_reset_tokens prt
         WHERE prt.token = $1`,
        [token]
      );

      if (result.rows.length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_TOKEN', message: 'This reset link is invalid.' }
        });
      }

      const resetToken = result.rows[0];

      // Check if already used
      if (resetToken.used_at) {
        return res.status(400).json({
          success: false,
          error: { code: 'TOKEN_USED', message: 'This reset link has already been used.' }
        });
      }

      // Check if expired
      if (new Date() > new Date(resetToken.expires_at)) {
        return res.status(400).json({
          success: false,
          error: { code: 'TOKEN_EXPIRED', message: 'This reset link has expired. Please request a new one.' }
        });
      }

      // Hash the new password
      const passwordHash = await bcrypt.hash(password, 10);

      // Update the user's password
      await db.query(
        'UPDATE admin_users SET password_hash = $1 WHERE id = $2',
        [passwordHash, resetToken.user_id]
      );

      // Mark token as used (single-use)
      await db.query(
        'UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1',
        [resetToken.id]
      );

      console.log(`✓ Password reset successful for user: ${resetToken.user_id}`);

      return res.status(200).json({
        success: true,
        message: 'Password reset successful. You can now log in.'
      });

    } catch (err) {
      console.error('Reset password error:', err.message);
      return res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' }
      });
    }
  });

  return router;
};
