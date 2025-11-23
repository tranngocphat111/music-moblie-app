const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const { v4: uuidv4 } = require("uuid");
// Đây là các schema cho các mảng lồng nhau
const SongSchema = new Schema({
  song_id: Number,
  title: String,
});

const ListenHistorySchema = new Schema({
  song_id: Number,
  title: String,
  artist: String,
  image_url: String,
  audio_url: String,
  duration: Number,
  lyric: [
    {
      time: Number,
      text: String,
    },
  ],
  listened_at: { type: Date, default: Date.now },
});

const PlaylistSchema = new Schema({
  playlist_id: Number,
  name: String,
  created_at: Date,
  songs: [SongSchema], // Mảng chứa các bài hát
});

// Đây là schema chính cho User
const UserSchema = new Schema(
  {
    user_id: {
      type: String,
      unique: true,
      default: uuidv4,
    },
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar_url: String,
    created_at: Date,
    playlists: [PlaylistSchema], // Mảng chứa các playlist
    favorite_songs: [SongSchema], // Mảng chứa các bài hát yêu thích
    listen_history: [ListenHistorySchema], // Mảng chứa lịch sử nghe
    socialAuth: {
      google: {
        id: String,
        accessToken: String,
        connectedAt: Date,
      },
      facebook: {
        id: String,
        accessToken: String,
        connectedAt: Date,
      },
    }, // Social authentication providers
    refreshTokens: [
      {
        token: String,
        createdAt: { type: Date, default: Date.now },
        expiresAt: Date,
        deviceInfo: String, // Optional: track which device
      },
    ], // Array of refresh tokens for multiple device support
    resetPasswordOTP: {
      code: String,
      expiresAt: Date,
      attempts: { type: Number, default: 0 }, 
    }, // OTP for password reset
  },
  { collection: "users" }
); // Tên collection (bảng) trong database

UserSchema.pre("save", function (next) {
  if (!this.user_id) {
    this.user_id = uuidv4();
  }
  next();
});
module.exports = mongoose.model("User", UserSchema);
