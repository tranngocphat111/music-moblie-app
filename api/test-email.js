// Test Email Service
require("dotenv").config();
const {
  sendResetPasswordEmail,
  sendWelcomeEmail,
} = require("./services/emailService");

console.log("🧪 Testing Email Service...\n");
console.log("Email User:", process.env.EMAIL_USER);
console.log("Email Service:", process.env.EMAIL_SERVICE);

// Test Reset Password Email
sendResetPasswordEmail(
  "phamdacthinh@gmail.com", // Thay bằng email của bạn
  "test-reset-token-123456",
  "Pham Dac Thinh"
)
  .then((result) => {
    console.log("\n✅ Reset Password Email Sent Successfully!");
    console.log("Result:", result);
  })
  .catch((error) => {
    console.error("\n❌ Failed to send email:");
    console.error(error.message);
  });
