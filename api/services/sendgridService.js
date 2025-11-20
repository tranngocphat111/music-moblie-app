/**
 * SendGrid Email Service
 *
 * Free tier: 100 emails/day
 * - No recipient restrictions (send to anyone)
 * - Fast delivery (similar to Resend)
 * - No DNS verification needed for basic sending
 * - Professional and reliable
 */

require("dotenv").config();
const sgMail = require("@sendgrid/mail");

// Initialize SendGrid with API key
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  console.log("✅ SendGrid initialized");
} else {
  console.warn("⚠️  SENDGRID_API_KEY not found in .env");
}

/**
 * Send Reset Password Email
 */
const sendResetPasswordEmail = async (email, resetToken, userName = "User") => {
  // Use web URL as primary (works in email clients)
  // The frontend will detect mobile and use deep link if needed
  const webUrl = `${
    process.env.FRONTEND_URL || "http://localhost:8081"
  }/forgot-password?token=${resetToken}`;

  // Deep link for mobile app (backup)
  const deepLinkUrl = `com.sptunes.musicmobileapp://reset-password?token=${resetToken}`;

  // Use web URL as primary because email clients block custom schemes
  const resetUrl = webUrl;

  const msg = {
    to: email,
    from:
      process.env.SENDGRID_FROM_EMAIL || "musicapp.sptunes.service@gmail.com", // Use verified sender
    subject: "Reset Your Password - SPTunes 🎵",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body {
              margin: 0;
              padding: 0;
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #1DB954 0%, #121212 100%);
            }
            .container {
              max-width: 600px;
              margin: 40px auto;
              background: #191414;
              border-radius: 16px;
              overflow: hidden;
              box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
            }
            .header {
              background: linear-gradient(135deg, #1DB954 0%, #1ed760 100%);
              padding: 40px 30px;
              text-align: center;
            }
            .logo {
              font-size: 48px;
              font-weight: 900;
              color: #000;
              letter-spacing: -2px;
              margin: 0;
            }
            .content {
              padding: 40px 30px;
              color: #ffffff;
            }
            .greeting {
              font-size: 24px;
              font-weight: 600;
              color: #1DB954;
              margin: 0 0 20px 0;
            }
            .message {
              font-size: 16px;
              line-height: 1.6;
              color: #b3b3b3;
              margin: 0 0 30px 0;
            }
            .button {
              display: inline-block;
              padding: 16px 48px;
              background: #1DB954;
              color: #000;
              text-decoration: none;
              border-radius: 500px;
              font-size: 16px;
              font-weight: 700;
              text-align: center;
              transition: all 0.3s ease;
            }
            .button:hover {
              background: #1ed760;
              transform: scale(1.05);
            }
            .link-box {
              background: #282828;
              padding: 16px;
              border-radius: 8px;
              word-break: break-all;
              font-size: 12px;
              color: #1DB954;
              margin: 20px 0;
            }
            .warning {
              background: rgba(29, 185, 84, 0.1);
              border-left: 4px solid #1DB954;
              padding: 16px;
              margin: 30px 0;
              border-radius: 4px;
            }
            .warning-title {
              font-size: 14px;
              font-weight: 600;
              color: #1DB954;
              margin: 0 0 8px 0;
            }
            .warning-text {
              font-size: 13px;
              color: #b3b3b3;
              margin: 0;
              line-height: 1.5;
            }
            .footer {
              background: #121212;
              padding: 30px;
              text-align: center;
              color: #535353;
              font-size: 12px;
            }
            .footer-brand {
              font-size: 18px;
              font-weight: 700;
              color: #1DB954;
              margin: 0 0 10px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 class="logo">SPTunes</h1>
            </div>
            <div class="content">
              <p class="greeting">Hi ${userName}! 👋</p>
              
              <p class="message">
                We received a request to reset your password for your SPTunes account. 
                Click the button below to create a new password:
              </p>

              <div style="text-align: center; margin: 40px 0;">
                <a href="${resetUrl}" class="button">Reset Password</a>
              </div>

              <p style="text-align: center; color: #535353; margin: 30px 0; font-size: 14px;">
                Or copy and paste this link:
              </p>
              
              <div class="link-box">${resetUrl}</div>
              
              <p style="text-align: center; color: #535353; margin: 20px 0; font-size: 13px;">
                If the button doesn't work, try opening this link in your browser:<br>
                <a href="${webUrl}" style="color: #1DB954; text-decoration: none;">${webUrl}</a>
              </p>

              <div class="warning">
                <p class="warning-title">⚠️ Important Security Notice</p>
                <p class="warning-text">
                  • This link will expire in <strong>1 hour</strong><br>
                  • If you didn't request this, please ignore this email<br>
                  • Your password won't change until you create a new one<br>
                  • Never share this link with anyone
                </p>
              </div>

              <p class="message">
                Keep enjoying unlimited music streaming! 🎵
              </p>
            </div>

            <div class="footer">
              <p class="footer-brand">SPTunes</p>
              <p>Your Music, Your Way</p>
              <p style="margin-top: 20px;">
                © 2025 SPTunes. All rights reserved.<br>
                This is an automated email, please do not reply.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const startTime = Date.now();
    const response = await sgMail.send(msg);
    const timeTaken = Date.now() - startTime;

    console.log(`✅ Reset password email sent via SendGrid in ${timeTaken}ms`);
    return {
      success: true,
      messageId: response[0].headers["x-message-id"],
      provider: "sendgrid",
      timeTaken,
    };
  } catch (error) {
    console.error("❌ SendGrid error:", error.response?.body || error.message);
    throw new Error("Failed to send email via SendGrid");
  }
};

/**
 * Send Welcome Email
 */
const sendWelcomeEmail = async (email, userName) => {
  const msg = {
    to: email,
    from:
      process.env.SENDGRID_FROM_EMAIL || "musicapp.sptunes.service@gmail.com",
    subject: "Welcome to SPTunes! 🎉🎵",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body {
              margin: 0;
              padding: 0;
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #1DB954 0%, #121212 100%);
            }
            .container {
              max-width: 600px;
              margin: 40px auto;
              background: #191414;
              border-radius: 16px;
              overflow: hidden;
              box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
            }
            .header {
              background: linear-gradient(135deg, #1DB954 0%, #1ed760 100%);
              padding: 40px 30px;
              text-align: center;
            }
            .logo {
              font-size: 48px;
              font-weight: 900;
              color: #000;
              letter-spacing: -2px;
              margin: 0;
            }
            .content {
              padding: 40px 30px;
              color: #ffffff;
            }
            .greeting {
              font-size: 28px;
              font-weight: 700;
              color: #1DB954;
              margin: 0 0 20px 0;
              text-align: center;
            }
            .message {
              font-size: 16px;
              line-height: 1.6;
              color: #b3b3b3;
              margin: 0 0 30px 0;
              text-align: center;
            }
            .feature-item {
              background: #282828;
              padding: 20px;
              border-radius: 12px;
              margin: 16px 0;
              display: flex;
              align-items: center;
            }
            .feature-icon {
              font-size: 32px;
              margin-right: 16px;
            }
            .feature-text h3 {
              color: #ffffff;
              font-size: 18px;
              margin: 0 0 8px 0;
            }
            .feature-text p {
              color: #b3b3b3;
              font-size: 14px;
              margin: 0;
            }
            .cta-button {
              display: block;
              padding: 16px 48px;
              background: #1DB954;
              color: #000;
              text-decoration: none;
              border-radius: 500px;
              font-size: 16px;
              font-weight: 700;
              text-align: center;
              margin: 30px auto;
              max-width: 200px;
            }
            .footer {
              background: #121212;
              padding: 30px;
              text-align: center;
              color: #535353;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 class="logo">SPTunes</h1>
            </div>

            <div class="content">
              <p class="greeting">Welcome to SPTunes! 🎉</p>
              
              <p class="message">
                Hi <strong style="color: #1DB954;">${userName}</strong>!<br>
                Thank you for joining SPTunes. We're excited to have you on board!
              </p>

              <div class="feature-item">
                <div class="feature-icon">🎵</div>
                <div class="feature-text">
                  <h3>Discover Music</h3>
                  <p>Explore millions of songs from your favorite artists</p>
                </div>
              </div>

              <div class="feature-item">
                <div class="feature-icon">❤️</div>
                <div class="feature-text">
                  <h3>Create Playlists</h3>
                  <p>Build your perfect soundtrack for any moment</p>
                </div>
              </div>

              <div class="feature-item">
                <div class="feature-icon">🔥</div>
                <div class="feature-text">
                  <h3>Trending Now</h3>
                  <p>Stay updated with the latest hits and releases</p>
                </div>
              </div>

              <a href="${
                process.env.FRONTEND_URL || "http://localhost:8081"
              }" class="cta-button">
                Start Listening
              </a>

              <p class="message" style="margin-top: 40px;">
                Get started now and enjoy unlimited music streaming!
              </p>
            </div>

            <div class="footer">
              <p style="font-size: 18px; font-weight: 700; color: #1DB954; margin: 0 0 10px 0;">SPTunes</p>
              <p>Your Music, Your Way</p>
              <p style="margin-top: 20px;">
                © 2025 SPTunes. All rights reserved.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const startTime = Date.now();
    const response = await sgMail.send(msg);
    const timeTaken = Date.now() - startTime;

    console.log(`✅ Welcome email sent via SendGrid in ${timeTaken}ms`);
    return {
      success: true,
      messageId: response[0].headers["x-message-id"],
      provider: "sendgrid",
      timeTaken,
    };
  } catch (error) {
    console.error("❌ SendGrid error:", error.response?.body || error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send Password Changed Email
 */
const sendPasswordChangedEmail = async (email, userName = "User") => {
  const msg = {
    to: email,
    from:
      process.env.SENDGRID_FROM_EMAIL || "musicapp.sptunes.service@gmail.com",
    subject: "Password Changed Successfully - SPTunes 🔒",
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body {
              margin: 0;
              padding: 0;
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              background: linear-gradient(135deg, #1DB954 0%, #121212 100%);
            }
            .container {
              max-width: 600px;
              margin: 40px auto;
              background: #191414;
              border-radius: 16px;
              overflow: hidden;
              box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
            }
            .header {
              background: linear-gradient(135deg, #1DB954 0%, #1ed760 100%);
              padding: 40px 30px;
              text-align: center;
            }
            .logo {
              font-size: 48px;
              font-weight: 900;
              color: #000;
              letter-spacing: -2px;
              margin: 0;
            }
            .content {
              padding: 40px 30px;
              color: #ffffff;
            }
            .greeting {
              font-size: 24px;
              font-weight: 600;
              color: #1DB954;
              margin: 0 0 20px 0;
            }
            .message {
              font-size: 16px;
              line-height: 1.6;
              color: #b3b3b3;
              margin: 0 0 30px 0;
            }
            .success-badge {
              background: rgba(29, 185, 84, 0.1);
              border: 2px solid #1DB954;
              border-radius: 12px;
              padding: 24px;
              text-align: center;
              margin: 30px 0;
            }
            .success-icon {
              font-size: 48px;
              margin-bottom: 16px;
            }
            .success-text {
              color: #1DB954;
              font-size: 18px;
              font-weight: 600;
              margin: 0;
            }
            .info-box {
              background: #282828;
              padding: 20px;
              border-radius: 8px;
              margin: 20px 0;
            }
            .info-box h3 {
              color: #ffffff;
              font-size: 16px;
              margin: 0 0 12px 0;
            }
            .info-box ul {
              margin: 0;
              padding-left: 20px;
              color: #b3b3b3;
              font-size: 14px;
            }
            .info-box li {
              margin: 8px 0;
            }
            .warning {
              background: rgba(255, 193, 7, 0.1);
              border-left: 4px solid #FFC107;
              padding: 16px;
              margin: 30px 0;
              border-radius: 4px;
            }
            .warning-text {
              font-size: 14px;
              color: #b3b3b3;
              margin: 0;
            }
            .footer {
              background: #121212;
              padding: 30px;
              text-align: center;
              color: #535353;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 class="logo">SPTunes</h1>
            </div>

            <div class="content">
              <p class="greeting">Hi ${userName}! 👋</p>

              <div class="success-badge">
                <div class="success-icon">✅</div>
                <p class="success-text">Your password has been changed successfully!</p>
              </div>
              
              <p class="message">
                This email confirms that your SPTunes account password was recently changed.
              </p>

              <div class="info-box">
                <h3>🔒 Security Information:</h3>
                <ul>
                  <li>Time: ${new Date().toLocaleString()}</li>
                  <li>All your sessions have been logged out for security</li>
                  <li>You'll need to sign in again with your new password</li>
                </ul>
              </div>

              <div class="warning">
                <p class="warning-text">
                  ⚠️ <strong>Didn't make this change?</strong><br>
                  If you didn't change your password, please contact our support team immediately 
                  or reset your password again to secure your account.
                </p>
              </div>

              <p class="message">
                Thank you for keeping your account secure! 🎵
              </p>
            </div>

            <div class="footer">
              <p style="font-size: 18px; font-weight: 700; color: #1DB954; margin: 0 0 10px 0;">SPTunes</p>
              <p>Your Music, Your Way</p>
              <p style="margin-top: 20px;">
                © 2025 SPTunes. All rights reserved.<br>
                This is an automated email, please do not reply.
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    const startTime = Date.now();
    const response = await sgMail.send(msg);
    const timeTaken = Date.now() - startTime;

    console.log(
      `✅ Password changed email sent via SendGrid in ${timeTaken}ms`
    );
    return {
      success: true,
      messageId: response[0].headers["x-message-id"],
      provider: "sendgrid",
      timeTaken,
    };
  } catch (error) {
    console.error("❌ SendGrid error:", error.response?.body || error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendResetPasswordEmail,
  sendWelcomeEmail,
  sendPasswordChangedEmail,
};
