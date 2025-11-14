// routes/artists.js
const express = require("express");
const router = express.Router();
const Artist = require("../models/Artist"); // Import model Artist
const {
  processMusicQuery,
  validateMusicQuery,
} = require("../middleware/musicController");

// GET: Tìm kiếm thông minh nghệ sĩ với Gemini AI
// Endpoint mới: /api/artists/smart-search?q=Cho tôi xem thông tin Sơn Tùng
router.get("/smart-search", validateMusicQuery, processMusicQuery);

// GET: Lấy TẤT CẢ nghệ sĩ
router.get("/", async (req, res) => {
  try {
    const artists = await Artist.find();
    res.json(artists);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET: Lấy MỘT nghệ sĩ bằng artist_id
router.get("/:id", async (req, res) => {
  try {
    // Dùng findOne với artist_id thay vì _id của Mongoose
    const artist = await Artist.findOne({ artist_id: req.params.id });
    if (artist == null) {
      return res.status(404).json({ message: "Không tìm thấy nghệ sĩ" });
    }
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST: Tạo một nghệ sĩ mới
router.post("/", async (req, res) => {
  const artist = new Artist({
    _id: req.body._id,
    artist_id: req.body.artist_id,
    name: req.body.name,
    bio: req.body.bio,
    image_url: req.body.image_url,
    albums: req.body.albums,
  });

  try {
    const newArtist = await artist.save();
    res.status(201).json(newArtist);
  } catch (err) {
    // 400 là lỗi do client (ví dụ: thiếu 'name', 'artist_id' bị trùng)
    res.status(400).json({ message: err.message });
  }
});

// PUT: Cập nhật một nghệ sĩ theo artist_id
router.put("/:id", async (req, res) => {
  try {
    const artist = await Artist.findOne({ artist_id: req.params.id });
    if (!artist) {
      return res.status(404).json({ message: "Không tìm thấy nghệ sĩ" });
    }

    // Cập nhật các field nếu có trong request
    if (req.body.name != null) {
      artist.name = req.body.name;
    }
    if (req.body.bio != null) {
      artist.bio = req.body.bio;
    }
    if (req.body.image_url != null) {
      artist.image_url = req.body.image_url;
    }
    if (req.body.albums != null) {
      artist.albums = req.body.albums;
    }

    const updatedArtist = await artist.save();
    res.json(updatedArtist);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE: Xóa một nghệ sĩ theo artist_id
router.delete("/:id", async (req, res) => {
  try {
    const artist = await Artist.findOne({ artist_id: req.params.id });
    if (!artist) {
      return res.status(404).json({ message: "Không tìm thấy nghệ sĩ" });
    }

    await Artist.deleteOne({ artist_id: req.params.id });
    res.json({ message: "Đã xóa nghệ sĩ thành công" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
