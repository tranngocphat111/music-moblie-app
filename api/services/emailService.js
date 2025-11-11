// services/emailService.js
const nodemailer = require("nodemailer");
require("dotenv").config();

/**
 * Email Service for sending various types of emails
 * Supports: Reset Password, Email Verification, Welcome emails, etc.
 */

// Create reusable transporter
let transporter;

/**
 * Initialize email transporter
 * Uses Gmail by default, can be configured for other providers
 */
const initializeTransporter = () => {
  if (transporter) return transporter;

  // Check if email service is configured
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.warn(
      "⚠️  Email service not configured. Set EMAIL_USER and EMAIL_PASSWORD in .env"
    );
    return null;
  }

  transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail", // gmail, outlook, yahoo, etc.
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD, // For Gmail, use App Password
    },
  });

  // Verify connection
  transporter.verify((error, success) => {
    if (error) {
      console.error("❌ Email service error:", error);
    } else {
      console.log("✅ Email service is ready");
    }
  });

  return transporter;
};

/**
 * Send Reset Password Email
 * @param {string} email - Recipient email
 * @param {string} resetToken - JWT reset token
 * @param {string} userName - User's name (optional)
 */
const sendResetPasswordEmail = async (email, resetToken, userName = "User") => {
  const transporter = initializeTransporter();

  if (!transporter) {
    console.log("📧 Email service not configured. Reset token:", resetToken);
    // In development, you can still return success
    return { success: true, dev: true };
  }

  // Frontend reset password URL
  const resetUrl = `${
    process.env.FRONTEND_URL || "http://localhost:8081"
  }/forgot-password?token=${resetToken}`;

  const mailOptions = {
    from: `"${process.env.APP_NAME || "Music App"}" <${
      process.env.EMAIL_USER
    }>`,
    to: email,
    subject: "Reset Your Password - Music App",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                     color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; 
                     color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
            .warning { background: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; 
                      margin: 20px 0; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Reset Your Password</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <p>We received a request to reset your password for your Music App account.</p>
              
              <p>Click the button below to reset your password:</p>
              
              <a href="${resetUrl}" class="button">Reset Password</a>
              
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #667eea;">${resetUrl}</p>
              
              <div class="warning">
                <strong>⚠️ Important:</strong>
                <ul>
                  <li>This link will expire in 1 hour</li>
                  <li>If you didn't request this, please ignore this email</li>
                  <li>Your password won't change until you create a new one</li>
                </ul>
              </div>
              
              <p>For security reasons, we cannot show your existing password.</p>
              
              <p>Best regards,<br>The Music App Team</p>
            </div>
            <div class="footer">
              <p>© 2024 Music App. All rights reserved.</p>
              <p>This is an automated email, please do not reply.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Hi ${userName},

We received a request to reset your password for your Music App account.

Click this link to reset your password:
${resetUrl}

This link will expire in 1 hour.

If you didn't request this, please ignore this email.
Your password won't change until you create a new one.

Best regards,
The Music App Team
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Reset password email sent:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Error sending reset password email:", error);
    throw new Error("Failed to send reset password email");
  }
};

/**
 * Send Welcome Email (after registration)
 * @param {string} email - Recipient email
 * @param {string} userName - User's name
 */
const sendWelcomeEmail = async (email, userName) => {
  const transporter = initializeTransporter();

  if (!transporter) {
    console.log("📧 Email service not configured. Skipping welcome email.");
    return { success: true, dev: true };
  }

  const mailOptions = {
    from: `"${process.env.APP_NAME || "Music App"}" <${
      process.env.EMAIL_USER
    }>`,
    to: email,
    subject: "Welcome to Music App! 🎵",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                     color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .feature { margin: 15px 0; padding: 15px; background: white; border-radius: 5px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Welcome to Music App!</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <p>Thank you for joining Music App! We're excited to have you on board.</p>
              
              <h3>What you can do:</h3>
              
              <div class="feature">
                🎵 <strong>Discover Music</strong><br>
                Explore millions of songs from your favorite artists
              </div>
              
              <div class="feature">
                ❤️ <strong>Create Playlists</strong><br>
                Build your perfect soundtrack for any moment
              </div>
              
              <div class="feature">
                👥 <strong>Follow Artists</strong><br>
                Stay updated with new releases from artists you love
              </div>
              
              <p>Get started now and enjoy unlimited music streaming!</p>
              
              <p>Best regards,<br>The Music App Team</p>
            </div>
            <div class="footer">
              <p>© 2024 Music App. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Welcome email sent:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Error sending welcome email:", error);
    // Don't throw error for welcome email - it's not critical
    return { success: false, error: error.message };
  }
};

/**
 * Send Email Verification Email
 * @param {string} email - Recipient email
 * @param {string} verificationToken - JWT verification token
 * @param {string} userName - User's name
 */
const sendVerificationEmail = async (
  email,
  verificationToken,
  userName = "User"
) => {
  const transporter = initializeTransporter();

  if (!transporter) {
    console.log(
      "📧 Email service not configured. Verification token:",
      verificationToken
    );
    return { success: true, dev: true };
  }

  const verifyUrl = `${
    process.env.FRONTEND_URL || "http://localhost:8081"
  }/verify-email?token=${verificationToken}`;

  const mailOptions = {
    from: `"${process.env.APP_NAME || "Music App"}" <${
      process.env.EMAIL_USER
    }>`,
    to: email,
    subject: "Verify Your Email - Music App",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                     color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #28a745; 
                     color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✉️ Verify Your Email</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <p>Thanks for signing up! Please verify your email address to activate your account.</p>
              
              <a href="${verifyUrl}" class="button">Verify Email</a>
              
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #667eea;">${verifyUrl}</p>
              
              <p><strong>This link will expire in 24 hours.</strong></p>
              
              <p>If you didn't create an account, you can safely ignore this email.</p>
              
              <p>Best regards,<br>The Music App Team</p>
            </div>
            <div class="footer">
              <p>© 2024 Music App. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Verification email sent:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Error sending verification email:", error);
    throw new Error("Failed to send verification email");
  }
};

/**
 * Send Password Changed Notification
 * @param {string} email - Recipient email
 * @param {string} userName - User's name
 */
const sendPasswordChangedEmail = async (email, userName = "User") => {
  const transporter = initializeTransporter();

  if (!transporter) {
    console.log(
      "📧 Email service not configured. Skipping password changed notification."
    );
    return { success: true, dev: true };
  }

  const mailOptions = {
    from: `"${process.env.APP_NAME || "Music App"}" <${
      process.env.EMAIL_USER
    }>`,
    to: email,
    subject: "Your Password Has Been Changed - Music App",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); 
                     color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .warning { background: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; 
                      margin: 20px 0; border-radius: 4px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Password Changed</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <p>This is a confirmation that your password has been successfully changed.</p>
              
              <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
              
              <div class="warning">
                <strong>⚠️ Didn't make this change?</strong><br>
                If you didn't change your password, please contact our support team immediately 
                and reset your password right away.
              </div>
              
              <p>Best regards,<br>The Music App Team</p>
            </div>
            <div class="footer">
              <p>© 2024 Music App. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Password changed email sent:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Error sending password changed email:", error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendResetPasswordEmail,
  sendWelcomeEmail,
  sendVerificationEmail,
  sendPasswordChangedEmail,
};
