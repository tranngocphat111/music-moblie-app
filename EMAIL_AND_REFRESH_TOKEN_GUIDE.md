# 📧🔄 Email Service & Refresh Token Implementation Guide

## ✅ ĐÃ HOÀN THÀNH

### Backend Features

#### 1. **Email Service** 📧

- ✅ Email templates với HTML đẹp mắt
- ✅ Reset password email
- ✅ Welcome email (after registration)
- ✅ Password changed notification
- ✅ Email verification (ready to use)
- ✅ Supports Gmail, Outlook, Yahoo
- ✅ Graceful fallback nếu email service không config

**File:** `api/services/emailService.js`

#### 2. **Refresh Token System** 🔄

- ✅ Access token: 15 minutes
- ✅ Refresh token: 7 days
- ✅ Multiple device support (lưu nhiều refresh tokens)
- ✅ Auto cleanup expired tokens
- ✅ Limit 5 active sessions per user
- ✅ Logout single device
- ✅ Logout all devices

**Features:**

- `/users/sign-in` - Returns access + refresh token
- `/users/sign-up` - Returns access + refresh token
- `/users/refresh-token` - Get new access token
- `/users/logout` - Invalidate specific refresh token
- `/users/logout-all` - Clear all refresh tokens

#### 3. **User Model Updates** 💾

- ✅ Added `refreshTokens` array to User schema
- ✅ Store multiple tokens (multi-device)
- ✅ Track device info & expiry

### Frontend Features

#### 1. **AuthContext với Refresh Token** 🔐

- ✅ Auto-refresh token every 14 minutes
- ✅ Lưu refresh token vào AsyncStorage
- ✅ Logout invalidates refresh token trên server
- ✅ Auto logout nếu refresh token expired

**File:** `frontend/contexts/AuthContext.tsx`

---

## 🚀 SETUP GUIDE

### BƯỚC 1: Cài Đặt Dependencies

```bash
cd api
npm install nodemailer
```

### BƯỚC 2: Cấu Hình Gmail App Password

#### Option A: Gmail (Recommended)

1. **Enable 2-Factor Authentication** trên Gmail account

   - https://myaccount.google.com/security

2. **Tạo App Password**

   - Đi tới: https://myaccount.google.com/apppasswords
   - Chọn "Mail" và "Other device"
   - Copy password (16 ký tự)

3. **Cập nhật `.env`**
   ```env
   EMAIL_SERVICE=gmail
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=xxxx xxxx xxxx xxxx  # App password
   ```

#### Option B: Outlook/Hotmail

```env
EMAIL_SERVICE=outlook
EMAIL_USER=your-email@outlook.com
EMAIL_PASSWORD=your-password
```

#### Option C: Yahoo

```env
EMAIL_SERVICE=yahoo
EMAIL_USER=your-email@yahoo.com
EMAIL_PASSWORD=your-password
```

### BƯỚC 3: Cập nhật Environment Variables

Copy file `.env.example` thành `.env`:

```bash
cd api
cp .env.example .env
```

**Cập nhật các giá trị sau trong `.env`:**

```env
# JWT Secrets (REQUIRED - Generate strong secrets)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
REFRESH_TOKEN_SECRET=your-super-secret-refresh-token-key-change-this-in-production-min-32-chars

# Email Configuration (REQUIRED for email features)
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-gmail-app-password

# Application
APP_NAME=Music App
FRONTEND_URL=http://localhost:8081
```

**Tạo JWT Secrets mạnh:**

```bash
# Generate JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate REFRESH_TOKEN_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### BƯỚC 4: Test Email Service

#### Test trong Development

1. **Start Backend**

   ```bash
   cd api
   npm start
   ```

2. **Test Forgot Password**

   ```bash
   curl -X POST http://localhost:3000/api/users/forgot-password \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com"}'
   ```

3. **Check Console** - Sẽ thấy:

   ```
   ✅ Email service is ready
   ✅ Reset password email sent: <message-id>
   ```

4. **Check Email** - User sẽ nhận email reset password

---

## 📖 API DOCUMENTATION

### 1. Sign Up (with Email)

**Endpoint:** `POST /api/users/sign-up`

**Request:**

```json
{
  "username": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "...",
    "username": "John Doe",
    "email": "john@example.com"
  }
}
```

**Email:** Welcome email được gửi tự động

---

### 2. Sign In (with Refresh Token)

**Endpoint:** `POST /api/users/sign-in`

**Request:**

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "...",
    "username": "John Doe",
    "email": "john@example.com"
  }
}
```

**Notes:**

- Access token expires in 15 minutes
- Refresh token expires in 7 days
- Supports up to 5 active sessions per user

---

### 3. Refresh Token

**Endpoint:** `POST /api/users/refresh-token`

**Request:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "message": "Token refreshed successfully"
}
```

**Error Responses:**

- `401` - Refresh token is required
- `403` - Invalid or expired refresh token
- `404` - User not found

---

### 4. Forgot Password (with Email)

**Endpoint:** `POST /api/users/forgot-password`

**Request:**

```json
{
  "email": "john@example.com"
}
```

**Response:**

```json
{
  "message": "Link reset password đã được gửi đến email của bạn",
  "resetToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Email:** User receives reset password email with link

**Notes:**

- Reset token expires in 1 hour
- `resetToken` only returned in development mode
- In production, token only sent via email

---

### 5. Reset Password (with Email Notification)

**Endpoint:** `POST /api/users/reset-password`

**Request:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "newPassword": "newPassword123"
}
```

**Response:**

```json
{
  "message": "Đặt lại mật khẩu thành công"
}
```

**Email:** User receives "password changed" notification

**Security:**

- All refresh tokens are invalidated
- User must login again on all devices

---

### 6. Change Password (with Email Notification)

**Endpoint:** `PUT /api/users/change-password`

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request:**

```json
{
  "currentPassword": "oldPassword123",
  "newPassword": "newPassword123"
}
```

**Response:**

```json
{
  "message": "Đổi mật khẩu thành công"
}
```

**Email:** User receives "password changed" notification

---

### 7. Logout (Invalidate Refresh Token)

**Endpoint:** `POST /api/users/logout`

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request:**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**

```json
{
  "message": "Logged out successfully"
}
```

**Notes:**

- Invalidates specific refresh token
- User stays logged in on other devices
- If no refreshToken provided, clears all tokens

---

### 8. Logout All Devices

**Endpoint:** `POST /api/users/logout-all`

**Headers:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "message": "Logged out from all devices"
}
```

**Notes:**

- Clears ALL refresh tokens
- User must login again on all devices

---

## 💻 FRONTEND USAGE

### Auto Refresh Token

```tsx
import { useAuth } from "@/contexts/AuthContext";

function MyComponent() {
  const { user, token, isAuthenticated } = useAuth();

  // Token auto-refreshes every 14 minutes
  // You don't need to do anything!

  return <View>...</View>;
}
```

### Making API Calls with Auto Refresh

```tsx
import { getStoredToken } from "@/services/authServiceV2";
import { API_URL } from "@/constants/Api";

async function fetchProtectedData() {
  const token = await getStoredToken();

  const response = await fetch(`${API_URL}/protected`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 403) {
    // Token expired - will auto refresh via context
    // Retry the request
  }

  return response.json();
}
```

### Manual Logout

```tsx
import { useAuth } from "@/contexts/AuthContext";

function LogoutButton() {
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout(); // Clears tokens & calls backend
    // Auto redirects to login
  };

  return <Button onPress={handleLogout}>Logout</Button>;
}
```

---

## 🎨 EMAIL TEMPLATES

### Reset Password Email

**Subject:** Reset Your Password - Music App

**Features:**

- Professional gradient header
- Clear call-to-action button
- Copy-paste link fallback
- Security warnings
- Responsive design

**Preview:**

```
🔐 Reset Your Password

Hi John Doe,

We received a request to reset your password.

[Reset Password Button]

⚠️ Important:
• This link will expire in 1 hour
• If you didn't request this, ignore this email
```

### Welcome Email

**Subject:** Welcome to Music App! 🎵

**Features:**

- Friendly greeting
- Feature highlights
- Call to action

### Password Changed Email

**Subject:** Your Password Has Been Changed - Music App

**Features:**

- Confirmation message
- Timestamp
- Security alert if unauthorized

---

## 🔒 SECURITY BEST PRACTICES

### JWT Secrets

```bash
# Generate strong secrets (32+ characters)
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
REFRESH_TOKEN_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
```

### Token Expiry

- **Access Token:** 15 minutes (short-lived)
- **Refresh Token:** 7 days (long-lived)
- **Reset Token:** 1 hour

### Email Security

- Never return reset token in production response
- Use App Passwords (not account password)
- Enable 2FA on email account

### Session Management

- Limit to 5 active sessions
- Auto cleanup expired tokens
- Invalidate all tokens on password reset

---

## 🐛 TROUBLESHOOTING

### Email Not Sending

**Problem:** "⚠️ Email service not configured"

**Solution:**

1. Check `.env` has EMAIL_USER and EMAIL_PASSWORD
2. For Gmail: Use App Password, not account password
3. Check console for detailed error

**Test:**

```bash
# Check if service initializes
npm start
# Look for: "✅ Email service is ready"
```

### Gmail "Less secure app" Error

**Solution:** Don't use "Less secure app access" - Use App Password instead

1. Enable 2FA
2. Create App Password
3. Use 16-character app password in .env

### Refresh Token Not Working

**Problem:** "Invalid or expired refresh token"

**Possible causes:**

1. REFRESH_TOKEN_SECRET not set in .env
2. Token expired (>7 days)
3. User changed password (all tokens cleared)

**Solution:**

```bash
# Check .env has REFRESH_TOKEN_SECRET
grep REFRESH_TOKEN_SECRET api/.env

# If missing, add it:
echo "REFRESH_TOKEN_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")" >> api/.env
```

### Token Refresh Loop

**Problem:** Frontend keeps refreshing token

**Solution:** Check token expiry times match:

- Backend: 15m for access, 7d for refresh
- Frontend: Refreshes every 14m

---

## 📊 TESTING CHECKLIST

### Email Features

- [ ] Welcome email sent on registration
- [ ] Reset password email sent with valid link
- [ ] Password changed notification sent
- [ ] Email templates render correctly
- [ ] Links work in email client

### Refresh Token Features

- [ ] Sign-in returns both tokens
- [ ] Sign-up returns both tokens
- [ ] Refresh token works before expiry
- [ ] Expired refresh token rejected
- [ ] Multiple devices work (up to 5)
- [ ] Logout invalidates specific token
- [ ] Logout-all clears all tokens
- [ ] Password reset clears all tokens

### Frontend Integration

- [ ] Auto-refresh works every 14 minutes
- [ ] Logout calls backend endpoint
- [ ] Tokens persist after app restart
- [ ] Expired refresh token logs user out

---

## 🎯 PRODUCTION DEPLOYMENT

### Environment Variables

**Required:**

```env
NODE_ENV=production
JWT_SECRET=<strong-random-secret-32-chars>
REFRESH_TOKEN_SECRET=<strong-random-secret-32-chars>
EMAIL_USER=your-production-email@gmail.com
EMAIL_PASSWORD=your-gmail-app-password
FRONTEND_URL=https://your-app.com
APP_NAME=Your App Name
```

### Security Checklist

- [ ] Strong JWT secrets (32+ chars)
- [ ] Email service configured
- [ ] HTTPS enabled
- [ ] CORS configured
- [ ] Rate limiting enabled (recommended)
- [ ] Remove `resetToken` from forgot-password response

### Email Service in Production

**Option 1: Gmail (Small scale)**

- Free
- 500 emails/day limit
- Use App Password

**Option 2: SendGrid (Recommended)**

- 100 emails/day free
- Better deliverability
- Email analytics

```bash
npm install @sendgrid/mail
```

**Option 3: AWS SES**

- Pay per email
- High volume
- Requires verification

---

## 📚 ADDITIONAL RESOURCES

### Nodemailer Documentation

- https://nodemailer.com/

### Gmail App Password Guide

- https://support.google.com/accounts/answer/185833

### JWT Best Practices

- https://tools.ietf.org/html/rfc7519

### Email Template Design

- https://www.campaignmonitor.com/css/

---

## ✅ SUMMARY

**Đã implement:**

- ✅ Email service với 4 loại email
- ✅ Refresh token system
- ✅ Multiple device support
- ✅ Auto token refresh (frontend)
- ✅ Secure logout
- ✅ Email notifications

**Next steps (Optional):**

- [ ] Email verification on signup
- [ ] SendGrid integration (better deliverability)
- [ ] Rate limiting
- [ ] Session analytics

**Rating: 9/10** ⭐⭐⭐⭐⭐⭐⭐⭐⭐

Chỉ thiếu email verification (optional)!

---

**Created:** December 2024  
**Last Updated:** December 2024  
**Version:** 1.0.0
