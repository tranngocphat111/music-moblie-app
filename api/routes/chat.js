// routes/chat.js
const express = require("express");
const router = express.Router();
const OpenAI = require("openai");
const Song = require("../models/Song");
const Artist = require("../models/Artist");

// Initialize xAI Grok
const xai = new OpenAI({
  apiKey: process.env.XAI_API_KEY , // Dùng XAI_API_KEY hoặc GEMINI_API_KEY
  baseURL: "https://api.x.ai/v1",
});

// Helper function to search songs
async function searchSongs(query) {
  try {
    const songs = await Song.find({
      $or: [
        { title: { $regex: query, $options: "i" } },
        { "artist.name": { $regex: query, $options: "i" } },
        { "album.title": { $regex: query, $options: "i" } },
      ],
    }).limit(10);
    return songs;
  } catch (error) {
    console.error("Error searching songs:", error);
    return [];
  }
}

// Helper function to search artists
async function searchArtists(query) {
  try {
    const artists = await Artist.find({
      $or: [
        { name: { $regex: query, $options: "i" } },
        { bio: { $regex: query, $options: "i" } },
      ],
    }).limit(5);
    return artists;
  } catch (error) {
    console.error("Error searching artists:", error);
    return [];
  }
}

// Helper function to get all songs
async function getAllSongs() {
  try {
    const songs = await Song.find().limit(50);
    return songs;
  } catch (error) {
    console.error("Error getting all songs:", error);
    return [];
  }
}

// Helper function to get all artists
async function getAllArtists() {
  try {
    const artists = await Artist.find();
    return artists;
  } catch (error) {
    console.error("Error getting all artists:", error);
    return [];
  }
}

// Helper function to get random songs
async function getRandomSongs(count = 5) {
  try {
    const songs = await Song.aggregate([{ $sample: { size: count } }]);
    return songs;
  } catch (error) {
    console.error("Error getting random songs:", error);
    return [];
  }
}

// POST /api/chat - AI chat endpoint
router.post("/", async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    // Analyze user intent and search database
    let songs = [];
    let artists = [];
    let searchPerformed = false;

    const lowerMessage = message.toLowerCase();

    // Detect greeting/chitchat (don't search for these)
    const isGreeting = /^(xin chào|chào|hello|hi|hey|how are you|bạn là ai|bạn tên gì)/i.test(message.trim());
    
    // Detect search intent - More comprehensive patterns
    const searchPatterns = [
      /tìm|search|find|play|phát|nghe|cho.*nghe|muốn nghe/i,
      /bài hát|song|nhạc|music|bài/i,
      /nghệ sĩ|artist|ca sĩ|singer/i,
      /album/i,
    ];

    const isSearchQuery = searchPatterns.some((pattern) =>
      pattern.test(message)
    );

    // Auto-search for short queries (1-3 words) that are not greetings
    const wordCount = message.trim().split(/\s+/).length;
    const isShortQuery = wordCount <= 3 && !isGreeting;

    if (isSearchQuery || isShortQuery) {
      // Extract search keywords - Remove common words
      let keywords = message
        .replace(
          /(tìm|search|find|play|phát|nghe|cho.*nghe|muốn nghe|bài hát|song|nhạc|music|nghệ sĩ|artist|ca sĩ|album|của|by|tôi|em|mình|cho|giúp|hãy|đi)/gi,
          " "
        )
        .replace(/\s+/g, " ")  // Remove multiple spaces
        .trim();

      // If short query, use the whole message as keyword
      if (isShortQuery && !isSearchQuery) {
        keywords = message.trim();
      }

      if (keywords && keywords.length > 1) {
        // Search for both songs and artists
        songs = await searchSongs(keywords);
        artists = await searchArtists(keywords);
        
        // IMPORTANT: If we found artists but no songs, get songs from those artists
        if (artists.length > 0 && songs.length === 0) {
          // Get all songs from the found artists
          const artistNames = artists.map(a => a.name);
          for (const artistName of artistNames) {
            const artistSongs = await searchSongs(artistName);
            songs = [...songs, ...artistSongs];
          }
          // Remove duplicates
          songs = songs.filter((song, index, self) =>
            index === self.findIndex((s) => s.song_id === song.song_id)
          );
        }
        
        searchPerformed = true;
      }
    }

    // Get context data
    let contextData = "";

    if (searchPerformed && (songs.length > 0 || artists.length > 0)) {
      contextData += "\n\nKết quả tìm kiếm:\n";

      if (songs.length > 0) {
        contextData += "\nBài hát:\n";
        songs.forEach((song, idx) => {
          contextData += `${idx + 1}. "${song.title}" - ${song.artist.name} (Album: ${song.album.title})\n`;
        });
      }

      if (artists.length > 0) {
        contextData += "\nNghệ sĩ:\n";
        artists.forEach((artist, idx) => {
          contextData += `${idx + 1}. ${artist.name} - ${artist.bio}\n`;
          if (artist.albums && artist.albums.length > 0) {
            contextData += `   Albums: ${artist.albums.map((a) => a.title).join(", ")}\n`;
          }
        });
      }
    } else if (
      lowerMessage.includes("gợi ý") ||
      lowerMessage.includes("recommend") ||
      lowerMessage.includes("ngẫu nhiên") ||
      lowerMessage.includes("random") ||
      lowerMessage.includes("hot") ||
      lowerMessage.includes("trending") ||
      lowerMessage.includes("hay nhất") ||
      lowerMessage.includes("mới nhất")
    ) {
      // Random recommendations for general queries
      songs = await getRandomSongs(5);
      contextData += "\n\nGợi ý bài hát:\n";
      songs.forEach((song, idx) => {
        contextData += `${idx + 1}. "${song.title}" - ${song.artist.name}\n`;
      });
    } else if (searchPerformed && songs.length === 0 && artists.length === 0) {
      // No results found, suggest random songs
      songs = await getRandomSongs(3);
      contextData += "\n\nKhông tìm thấy kết quả chính xác. Dưới đây là một số gợi ý:\n";
      songs.forEach((song, idx) => {
        contextData += `${idx + 1}. "${song.title}" - ${song.artist.name}\n`;
      });
    }

    // Build conversation context
    let conversationContext = "";
    if (conversationHistory.length > 0) {
      conversationContext = "\nLịch sử hội thoại:\n";
      conversationHistory.slice(-5).forEach((msg) => {
        conversationContext += `${msg.role === "user" ? "Người dùng" : "AI"}: ${msg.content}\n`;
      });
    }

    // Create system prompt
    const systemPrompt = `Bạn là trợ lý AI của ứng dụng nghe nhạc SPTunes.

🚫 CẤM TUYỆT ĐỐI:
- KHÔNG được đề cập TÊN bài hát hoặc nghệ sĩ KHÔNG có trong danh sách kết quả bên dưới
- KHÔNG được tự sáng tạo hoặc "tưởng tượng" ra tên bài hát
- KHÔNG được nói "bài hát X của nghệ sĩ Y" nếu không có trong kết quả

✅ CHỈ ĐƯỢC:
- Nói chung chung: "Tôi tìm thấy những bài hát hay", "Dưới đây là gợi ý cho bạn"
- Đếm số lượng: "Tôi tìm thấy ${songs.length} bài hát"
- Khuyến khích: "Hãy bấm vào bài hát bên dưới để nghe"
- Nếu KHÔNG có kết quả: "Xin lỗi, tôi không tìm thấy bài hát nào"

${conversationContext}
${contextData}

Câu hỏi: ${message}

Trả lời NGẮN GỌN (1-2 câu), KHÔNG nêu tên bài hát cụ thể:`;

    // Generate AI response using Grok
    const completion = await xai.chat.completions.create({
      model: "grok-beta", // hoặc "grok-2-latest"
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: message,
        },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });
    
    let aiMessage = completion.choices[0].message.content;
    
    // Safety check: If AI mentions songs but we have no results, add disclaimer
    if (songs.length === 0 && artists.length === 0) {
      const mentionsSongs = /bài hát|nhạc|song|track/i.test(aiMessage);
      if (mentionsSongs && !aiMessage.includes("không tìm thấy") && !aiMessage.includes("xin lỗi")) {
        aiMessage += "\n\n(Lưu ý: Hiện tại không có bài hát nào trong kết quả tìm kiếm. Hãy thử từ khóa khác!)";
      }
    }

    // Prepare response data
    const responseData = {
      message: aiMessage,
      songs: songs.map((song) => ({
        song_id: song.song_id,
        title: song.title,
        artist: song.artist,
        album: song.album,
        image_url: song.image_url,
        audio_url: song.audio_url,
        duration: song.duration,
        lyric: song.lyric || [],
      })),
      artists: artists.map((artist) => ({
        artist_id: artist.artist_id,
        name: artist.name,
        bio: artist.bio,
        image_url: artist.image_url,
        albums: artist.albums || [],
      })),
    };

    res.json(responseData);
  } catch (error) {
    console.error("Chat error:", error);
    res.status(500).json({
      error: "Đã có lỗi xảy ra khi xử lý tin nhắn",
      message: error.message,
    });
  }
});

// GET /api/chat/suggestions - Get conversation starters
router.get("/suggestions", async (req, res) => {
  try {
    const suggestions = [
      "🎵 Gợi ý bài hát hot nhất",
      "🎤 Tìm bài hát của Sơn Tùng M-TP",
      "💿 Cho tôi nghe nhạc ballad",
      "🔥 Top bài hát trending",
      "🎸 Nghệ sĩ nổi bật tuần này",
      "🎹 Nhạc Việt mới nhất",
    ];
    res.json({ suggestions });
  } catch (error) {
    console.error("Error getting suggestions:", error);
    res.status(500).json({ error: "Không thể lấy gợi ý" });
  }
});

module.exports = router;

