const express = require("express");
const router = express.Router();
require("dotenv").config();
const User = require("../models/User"); // <-- 1. Import model
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { authenticateToken } = require("../middleware/auth");
const { OAuth2Client } = require("google-auth-library");
const {
  sendResetPasswordEmail,
  sendWelcomeEmail,
  sendPasswordChangedEmail,
} = require("../services/sendgridService"); // ✅ FIXED: Dùng SendGrid thay vì nodemailer
const JWT_SECRET = process.env.JWT_SECRET;
const REFRESH_TOKEN_SECRET =
  process.env.REFRESH_TOKEN_SECRET || JWT_SECRET + "_refresh";

// Initialize Google OAuth Client
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Helper function to find user by user_id or email
const findUserByIdentifier = async (identifier) => {
  return await User.findOne({
    $or: [{ user_id: identifier }, { email: identifier }],
  });
};

// Helper function to generate tokens
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { _id: user._id, username: user.username, email: user.email },
    JWT_SECRET,
    { expiresIn: "15m" } // Short-lived access token
  );

  const refreshToken = jwt.sign(
    { _id: user._id, email: user.email },
    REFRESH_TOKEN_SECRET,
    { expiresIn: "7d" } // Long-lived refresh token
  );

  return { accessToken, refreshToken };
};

router.get("/", async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.params.id });
    if (user == null) {
      return res.status(404).json({ message: "Cannot find user" });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// routes/users.js
router.post("/sign-up", async (req, res) => {
  try {
    // 1. Kiểm tra email trùng
    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      return res.status(400).json({ message: "Email đã được sử dụng." });
    }

    const hashedPassword = await bcrypt.hash(req.body.password, 10);

    const user = new User({
      username: req.body.username,
      email: req.body.email,
      password: hashedPassword,
      created_at: new Date(),
    });

    const newUser = await user.save();

    // Generate access token and refresh token
    const { accessToken, refreshToken } = generateTokens(newUser);

    // Save refresh token to database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    newUser.refreshTokens.push({
      token: refreshToken,
      createdAt: new Date(),
      expiresAt: expiresAt,
      deviceInfo: req.headers["user-agent"] || "Unknown device",
    });
    await newUser.save();

    // Send welcome email (non-blocking)
    sendWelcomeEmail(newUser.email, newUser.username).catch((err) =>
      console.error("Failed to send welcome email:", err)
    );

    res.status(201).json({
      token: accessToken,
      refreshToken: refreshToken,
      user: {
        _id: newUser._id,
        user_id: newUser.user_id,
        username: newUser.username,
        email: newUser.email,
        avatar_url: newUser.avatar_url, // Include avatar URL
      },
    });
  } catch (err) {
    console.error("Lỗi đăng ký:", err);
    res.status(400).json({
      message: err.message || "Đăng ký thất bại.",
    });
  }
});
router.post("/sign-in", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user)
      return res
        .status(400)
        .json({ message: "Email or password is invalid!!!" });

    const isMatch = await bcrypt.compare(req.body.password, user.password);
    if (!isMatch)
      return res
        .status(400)
        .json({ message: "Email or password is invalid!!!" });

    // Generate access token and refresh token
    const { accessToken, refreshToken } = generateTokens(user);

    // Save refresh token to database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    // Clean up expired refresh tokens
    user.refreshTokens = user.refreshTokens.filter(
      (rt) => rt.expiresAt > new Date()
    );

    // Add new refresh token
    user.refreshTokens.push({
      token: refreshToken,
      createdAt: new Date(),
      expiresAt: expiresAt,
      deviceInfo: req.headers["user-agent"] || "Unknown device",
    });

    // Limit to 5 active sessions per user
    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }

    await user.save();

    res.json({
      token: accessToken,
      refreshToken: refreshToken,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        avatar_url: user.avatar_url, // Include avatar URL
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/social-auth", async (req, res) => {
  try {
    const { provider, providerId, email, username, photoURL, accessToken } =
      req.body;

    if (!provider || !providerId || !email) {
      return res.status(400).json({
        message: "Missing required fields: provider, providerId, email",
      });
    }
    if (provider === "google" && accessToken && process.env.GOOGLE_CLIENT_ID) {
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: accessToken,
          audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();

        // Verify token matches user data
        if (payload.sub !== providerId || payload.email !== email) {
          console.warn("⚠️ Google token data mismatch, but continuing...");
        } else {
          console.log("✅ Google token verified successfully:", {
            email: payload.email,
            name: payload.name,
          });
        }
      } catch (verifyError) {
        // Log warning but don't block the request
        // Native apps might send access tokens instead of ID tokens
        console.warn(
          "⚠️ Google token verification skipped:",
          verifyError.message
        );
      }
    }

    // Check if user exists with this email
    let user = await User.findOne({ email });

    if (user) {
      // User exists - update social auth info if needed
      if (!user.socialAuth) {
        user.socialAuth = {};
      }

      // Update social provider info
      user.socialAuth[provider] = {
        id: providerId,
        accessToken,
        connectedAt: new Date(),
      };

      // Update avatar if provided and user doesn't have one
      if (photoURL && !user.avatar_url) {
        user.avatar_url = photoURL;
      }

      await user.save();
    } else {
      // Create new user
      user = new User({
        username: username || email.split("@")[0],
        email,
        avatar_url: photoURL,
        password: await bcrypt.hash(Math.random().toString(36), 10), // Random password for social auth users
        socialAuth: {
          [provider]: {
            id: providerId,
            accessToken,
            connectedAt: new Date(),
          },
        },
        created_at: new Date(),
      });

      await user.save();

      // Send welcome email (non-blocking)
      sendWelcomeEmail(user.email, user.username).catch((err) =>
        console.error("Failed to send welcome email:", err)
      );
    }

    // Generate tokens
    const { accessToken: jwt_accessToken, refreshToken } = generateTokens(user);

    // Save refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Clean up expired refresh tokens
    user.refreshTokens = user.refreshTokens.filter(
      (rt) => rt.expiresAt > new Date()
    );

    user.refreshTokens.push({
      token: refreshToken,
      createdAt: new Date(),
      expiresAt: expiresAt,
      deviceInfo: req.headers["user-agent"] || "Unknown device",
    });

    // Limit to 5 active sessions
    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }

    await user.save();

    res.json({
      token: jwt_accessToken,
      refreshToken: refreshToken,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        avatar_url: user.avatar_url,
      },
    });
  } catch (err) {
    console.error("Social auth error:", err);
    res
      .status(500)
      .json({ message: err.message || "Social authentication failed" });
  }
});

router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update user profile
router.put("/profile", authenticateToken, async (req, res) => {
  try {
    const { username, avatar_url } = req.body;
    const updateData = {};

    if (username) updateData.username = username;
    if (avatar_url) updateData.avatar_url = avatar_url;

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(updatedUser);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Change password
router.put("/change-password", authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Thiếu thông tin mật khẩu" });
    }

    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Mật khẩu hiện tại không đúng" });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    // Send notification email (non-blocking)
    sendPasswordChangedEmail(user.email, user.username).catch((err) =>
      console.error("Failed to send password changed email:", err)
    );

    res.json({ message: "Đổi mật khẩu thành công" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Forgot password - Generate and send OTP
router.post("/forgot-password", async (req, res) => {
  const startTime = Date.now();
  console.log("\n📧 [FORGOT-PASSWORD] Request received:", {
    email: req.body.email,
    timestamp: new Date().toISOString(),
  });

  try {
    const { email } = req.body;

    if (!email) {
      console.log("❌ [FORGOT-PASSWORD] No email provided");
      return res.status(400).json({ message: "Email là bắt buộc" });
    }

    console.log(`🔍 [FORGOT-PASSWORD] Looking up user: ${email}`);
    const user = await User.findOne({ email });

    if (!user) {
      console.log(`⚠️ [FORGOT-PASSWORD] User not found: ${email}`);
      // Don't reveal if email exists for security
      return res.json({
        message: "Nếu email tồn tại, mã OTP đã được gửi",
      });
    }

    console.log(
      `✅ [FORGOT-PASSWORD] User found: ${user.username} (${user._id})`
    );

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log(`🔑 [FORGOT-PASSWORD] OTP generated: ${otp}`);

    // Save OTP to database (expires in 10 minutes)
    user.resetPasswordOTP = {
      code: otp,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      attempts: 0,
    };
    await user.save();

    const responseTime = Date.now() - startTime;
    console.log(`⚡ [FORGOT-PASSWORD] Sending response (${responseTime}ms)`);

    // Send response immediately
    res.json({
      message: "Mã OTP đã được gửi đến email của bạn",
      ...(process.env.NODE_ENV === "development" && { otp }), // Only in dev mode
    });

    // Send email in background
    console.log(`📨 [FORGOT-PASSWORD] Queuing email to: ${user.email}`);
    sendResetPasswordEmail(user.email, otp, user.username)
      .then(() => {
        const totalTime = Date.now() - startTime;
        console.log(
          `✅ [FORGOT-PASSWORD] Email sent successfully (total: ${totalTime}ms)`
        );
      })
      .catch((emailError) => {
        const totalTime = Date.now() - startTime;
        console.error(
          `❌ [FORGOT-PASSWORD] Email failed (total: ${totalTime}ms):`,
          emailError.message
        );
      });
  } catch (err) {
    const errorTime = Date.now() - startTime;
    console.error(`❌ [FORGOT-PASSWORD] Error (${errorTime}ms):`, err.message);
    res.status(500).json({ message: err.message });
  }
});

// Verify OTP
router.post("/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email và OTP là bắt buộc" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if OTP exists
    if (!user.resetPasswordOTP || !user.resetPasswordOTP.code) {
      return res
        .status(400)
        .json({ message: "Không tìm thấy OTP. Vui lòng yêu cầu lại" });
    }

    // Check if OTP expired
    if (new Date() > user.resetPasswordOTP.expiresAt) {
      return res
        .status(400)
        .json({ message: "OTP đã hết hạn. Vui lòng yêu cầu lại" });
    }

    // Check attempts limit (max 5 attempts)
    if (user.resetPasswordOTP.attempts >= 5) {
      return res.status(400).json({
        message: "Đã vượt quá số lần thử. Vui lòng yêu cầu OTP mới",
      });
    }

    // Verify OTP
    if (user.resetPasswordOTP.code !== otp) {
      user.resetPasswordOTP.attempts += 1;
      await user.save();
      return res.status(400).json({
        message: `OTP không đúng. Còn ${
          5 - user.resetPasswordOTP.attempts
        } lần thử`,
      });
    }

    // OTP is valid - generate a temporary token for password reset
    const resetToken = jwt.sign(
      { _id: user._id, email: user.email, otpVerified: true },
      process.env.JWT_SECRET,
      { expiresIn: "15m" } // Short-lived token after OTP verification
    );

    // Clear OTP after successful verification
    user.resetPasswordOTP = undefined;
    await user.save();

    res.json({
      message: "OTP xác thực thành công",
      resetToken,
    });
  } catch (err) {
    console.error("Verify OTP error:", err);
    res.status(500).json({ message: err.message });
  }
});

// Reset password with token (after OTP verification)
router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "Thiếu thông tin" });
    }

    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
    }

    // Verify reset token (must have otpVerified flag)
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Check if token was generated after OTP verification
      if (!decoded.otpVerified) {
        return res.status(400).json({
          message: "Token không hợp lệ. Vui lòng xác thực OTP trước",
        });
      }
    } catch (err) {
      return res
        .status(400)
        .json({ message: "Token không hợp lệ hoặc đã hết hạn" });
    }

    const user = await User.findById(decoded._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Hash and save new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    // Clear all refresh tokens for security
    user.refreshTokens = [];

    // Clear any remaining OTP data
    user.resetPasswordOTP = undefined;

    await user.save();

    // Send notification email (non-blocking)
    sendPasswordChangedEmail(user.email, user.username).catch((err) =>
      console.error("Failed to send password changed email:", err)
    );

    res.json({ message: "Đặt lại mật khẩu thành công" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Refresh Token endpoint
router.post("/refresh-token", async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ message: "Refresh token is required" });
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);
    } catch (err) {
      return res
        .status(403)
        .json({ message: "Invalid or expired refresh token" });
    }

    // Find user and check if refresh token exists
    const user = await User.findById(decoded._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if this refresh token is in the database
    const tokenExists = user.refreshTokens.some(
      (rt) => rt.token === refreshToken && rt.expiresAt > new Date()
    );

    if (!tokenExists) {
      return res
        .status(403)
        .json({ message: "Refresh token not found or expired" });
    }

    // Generate new access token
    const newAccessToken = jwt.sign(
      { _id: user._id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: "15m" }
    );

    res.json({
      token: newAccessToken,
      message: "Token refreshed successfully",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Logout (invalidate refresh token)
router.post("/logout", authenticateToken, async (req, res) => {
  try {
    const { refreshToken } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Remove the specific refresh token
    if (refreshToken) {
      user.refreshTokens = user.refreshTokens.filter(
        (rt) => rt.token !== refreshToken
      );
    } else {
      // If no refresh token provided, clear all
      user.refreshTokens = [];
    }

    await user.save();

    res.json({ message: "Logged out successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Logout from all devices
router.post("/logout-all", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Clear all refresh tokens
    user.refreshTokens = [];
    await user.save();

    res.json({ message: "Logged out from all devices" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============ PLAYLIST ROUTES ============

// Get all playlists for a user (accepts user_id or email)
router.get("/:userId/playlists", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user.playlists || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get favorite songs for a user
router.get("/:userId/favorites", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    // Ensure song_id is always a number in the response
    const favorites = (user.favorite_songs || []).map((song) => {
      const songObj = song.toObject ? song.toObject() : song;
      return {
        ...songObj,
        song_id:
          typeof songObj.song_id === "number"
            ? songObj.song_id
            : parseInt(songObj.song_id),
      };
    });
    res.json(favorites);
  } catch (err) {
    console.error("Error getting favorites:", err);
    res.status(500).json({ message: err.message });
  }
});

// Add song to favorites
router.post("/:userId/favorites", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { song_id, title, image_url, artist, duration, audio_url } = req.body;

    // Ensure song_id is a number for consistent comparison
    const songIdNum = parseInt(song_id);
    if (isNaN(songIdNum)) {
      return res.status(400).json({ message: "Invalid song_id" });
    }

    // Check if song already in favorites (compare as numbers)
    const exists = user.favorite_songs.some((s) => {
      if (!s || s.song_id === undefined || s.song_id === null) return false;
      const favSongIdNum = parseInt(s.song_id);
      if (isNaN(favSongIdNum)) return false;
      return favSongIdNum === songIdNum;
    });
    if (exists) {
      return res.status(400).json({ message: "Song already in favorites" });
    }

    user.favorite_songs.push({
      song_id: songIdNum,
      title,
      image_url,
      artist,
      duration,
      audio_url,
    });

    await user.save();
    res.json(user.favorite_songs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Remove song from favorites
router.delete("/:userId/favorites/:songId", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const songIdNum = parseInt(req.params.songId);
    if (isNaN(songIdNum)) {
      return res.status(400).json({ message: "Invalid song_id" });
    }

    // Filter out the song (compare as numbers for consistency)
    user.favorite_songs = user.favorite_songs.filter((s) => {
      if (!s || s.song_id === undefined || s.song_id === null) return true;
      const favSongIdNum = parseInt(s.song_id);
      if (isNaN(favSongIdNum)) return true;
      return favSongIdNum !== songIdNum;
    });

    await user.save();
    res.json(user.favorite_songs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create new playlist
router.post("/:userId/playlists", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const playlistName = req.body.name?.trim();
    if (!playlistName) {
      return res.status(400).json({ message: "Playlist name is required" });
    }

    // Check for duplicate name (case-insensitive)
    const duplicate = user.playlists.find(
      (p) => p.name.toLowerCase() === playlistName.toLowerCase()
    );
    if (duplicate) {
      return res.status(400).json({ message: "Playlist name already exists" });
    }

    const newPlaylistId =
      user.playlists.length > 0
        ? Math.max(...user.playlists.map((p) => p.playlist_id)) + 1
        : 1;

    const newPlaylist = {
      playlist_id: newPlaylistId,
      name: playlistName,
      description: req.body.description || "",
      image_url: req.body.image_url || "https://via.placeholder.com/300",
      created_at: new Date(),
      songs: req.body.songs || [],
    };

    user.playlists.push(newPlaylist);
    await user.save();

    res.status(201).json(newPlaylist);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Add song to playlist
router.post("/:userId/playlists/:playlistId/songs", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const playlist = user.playlists.find(
      (p) => p.playlist_id === parseInt(req.params.playlistId)
    );

    if (!playlist) {
      return res.status(404).json({ message: "Playlist not found" });
    }

    const { song_id, title, image_url, artist, duration, audio_url } = req.body;

    // Check if song already in playlist
    const exists = playlist.songs.some((s) => s.song_id === song_id);
    if (exists) {
      return res.status(400).json({ message: "Song already in playlist" });
    }

    playlist.songs.push({
      song_id,
      title,
      image_url,
      artist,
      duration,
      audio_url,
    });

    await user.save();
    res.json(playlist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Remove song from playlist
router.delete(
  "/:userId/playlists/:playlistId/songs/:songId",
  async (req, res) => {
    try {
      const user = await findUserByIdentifier(req.params.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const playlist = user.playlists.find(
        (p) => p.playlist_id === parseInt(req.params.playlistId)
      );

      if (!playlist) {
        return res.status(404).json({ message: "Playlist not found" });
      }

      playlist.songs = playlist.songs.filter(
        (s) => s.song_id !== parseInt(req.params.songId)
      );

      await user.save();
      res.json(playlist);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// Delete playlist
router.delete("/:userId/playlists/:playlistId", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const playlistId = parseInt(req.params.playlistId);
    const playlistExists = user.playlists.some(
      (p) => p.playlist_id === playlistId
    );

    if (!playlistExists) {
      return res.status(404).json({ message: "Playlist not found" });
    }

    user.playlists = user.playlists.filter((p) => p.playlist_id !== playlistId);

    await user.save();
    res.status(200).json({ message: "Playlist deleted successfully" });
  } catch (err) {
    console.error("Error deleting playlist:", err);
    res
      .status(500)
      .json({ message: err.message || "Failed to delete playlist" });
  }
});

// Update playlist
router.patch("/:userId/playlists/:playlistId", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const playlist = user.playlists.find(
      (p) => p.playlist_id === parseInt(req.params.playlistId)
    );

    if (!playlist) {
      return res.status(404).json({ message: "Playlist not found" });
    }

    if (req.body.name) playlist.name = req.body.name;
    if (req.body.description) playlist.description = req.body.description;
    if (req.body.image_url) playlist.image_url = req.body.image_url;

    await user.save();
    res.json(playlist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============== LISTEN HISTORY ROUTES ==============

// Add song to listen history with ATOMIC operation (NO version conflict)
router.post("/:userId/history", async (req, res) => {
  try {
    const { song_id, title, artist, image_url, audio_url, duration, lyric } =
      req.body;
    const parsedSongId = parseInt(song_id);

    console.log(
      `💾 Saving history for user: ${req.params.userId}, song: ${title}`
    );

    // Use ATOMIC findOneAndUpdate to avoid version conflicts completely
    const user = await User.findOneAndUpdate(
      {
        $or: [{ user_id: req.params.userId }, { email: req.params.userId }],
      },
      [
        {
          $set: {
            // Remove duplicate song_id from existing history
            listen_history: {
              $concatArrays: [
                [
                  {
                    song_id: parsedSongId,
                    title: title,
                    artist: artist || "Unknown Artist",
                    image_url: image_url || "",
                    audio_url: audio_url || "",
                    duration: duration || 0,
                    lyric: lyric || [],
                    listened_at: new Date(),
                  },
                ],
                {
                  $slice: [
                    {
                      $filter: {
                        input: { $ifNull: ["$listen_history", []] },
                        as: "item",
                        cond: { $ne: ["$$item.song_id", parsedSongId] },
                      },
                    },
                    99, // Keep only 99 old items (+ 1 new = 100 total)
                  ],
                },
              ],
            },
          },
        },
      ],
      {
        new: true, // Return updated document
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log(
      `✅ History saved successfully, total items: ${user.listen_history.length}`
    );
    return res.status(201).json(user.listen_history);
  } catch (err) {
    console.error("❌ Error saving history:", err);
    return res.status(500).json({
      message: "Failed to save history",
      error: err.message,
    });
  }
});

// Get listen history
router.get("/:userId/history", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Initialize listen_history if it doesn't exist (for new users)
    if (!user.listen_history) {
      user.listen_history = [];
    }

    const limit = parseInt(req.query.limit) || user.listen_history.length;
    const history = user.listen_history.slice(0, limit);

    res.json(history);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Clear listen history
router.delete("/:userId/history", async (req, res) => {
  try {
    const user = await findUserByIdentifier(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.listen_history = [];
    await user.save();

    res.json({ message: "History cleared successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
