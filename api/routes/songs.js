// routes/songs.js
const express = require("express");
const router = express.Router();
const Song = require("../models/Song"); // Import model Song
const {
  processMusicQuery,
  validateMusicQuery,
} = require("../middleware/musicController");

// GET: Tìm kiếm thông minh với Gemini AI
// Endpoint mới: /api/songs/smart-search?q=Nghe nhạc Sơn Tùng MTP
router.get("/smart-search", validateMusicQuery, processMusicQuery);

// GET: Lấy TẤT CẢ bài hát
router.get("/", async (req, res) => {
  try {
    const songs = await Song.find(); // Tìm tất cả bài hát
    res.json(songs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET: Lấy MỘT bài hát bằng song_id
router.get("/:id", async (req, res) => {
  try {
    const song = await Song.findOne({ song_id: req.params.id });
    if (song == null) {
      return res.status(404).json({ message: "Không tìm thấy bài hát" });
    }
    res.json(song);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST: Tạo một bài hát mới (bạn có thể dùng Postman để test)
router.post("/", async (req, res) => {
  const song = new Song({
    _id: req.body._id,
    song_id: req.body.song_id,
    title: req.body.title,
    duration: req.body.duration,
    image_url: req.body.image_url,
    audio_url: req.body.audio_url,
    artist: req.body.artist,
    album: req.body.album,
    lyric: req.body.lyric,
  });

  try {
    const newSong = await song.save();
    res.status(201).json(newSong);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT: Cập nhật một bài hát theo song_id
router.put("/:id", async (req, res) => {
  try {
    const song = await Song.findOne({ song_id: req.params.id });
    if (!song) {
      return res.status(404).json({ message: "Không tìm thấy bài hát" });
    }

    // Cập nhật các field nếu có trong request
    if (req.body.title != null) {
      song.title = req.body.title;
    }
    if (req.body.duration != null) {
      song.duration = req.body.duration;
    }
    if (req.body.image_url != null) {
      song.image_url = req.body.image_url;
    }
    if (req.body.audio_url != null) {
      song.audio_url = req.body.audio_url;
    }
    if (req.body.artist != null) {
      song.artist = req.body.artist;
    }
    if (req.body.album != null) {
      song.album = req.body.album;
    }
    if (req.body.lyric != null) {
      song.lyric = req.body.lyric;
    }

    const updatedSong = await song.save();
    res.json(updatedSong);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE: Xóa một bài hát theo song_id
router.delete("/:id", async (req, res) => {
  try {
    const song = await Song.findOne({ song_id: req.params.id });
    if (!song) {
      return res.status(404).json({ message: "Không tìm thấy bài hát" });
    }

    await Song.deleteOne({ song_id: req.params.id });
    res.json({ message: "Đã xóa bài hát thành công" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
