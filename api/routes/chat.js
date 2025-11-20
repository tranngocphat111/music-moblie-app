// routes/chat.js
const express = require("express");
const router = express.Router();
const Groq = require("groq-sdk");
const Song = require("../models/Song");
const Artist = require("../models/Artist");

// Initialize Groq AI
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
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

// Helper function to count songs by artist
async function countSongsByArtist(artistName) {
  try {
    const count = await Song.countDocuments({
      "artist.name": { $regex: artistName, $options: "i" }
    });
    return count;
  } catch (error) {
    console.error("Error counting songs by artist:", error);
    return 0;
  }
}

// Helper function to search songs by mood/emotion
// Tìm trong lyric, album description, và artist bio
async function searchSongsByMood(moodKeyword) {
  try {
    // Map từ khóa cảm xúc sang các từ liên quan
    const moodMap = {
      "vui": ["vui", "hạnh phúc", "tươi", "sáng", "yêu đời", "hân hoan", "phấn khởi", "hào hứng", "tích cực"],
      "buồn": ["buồn", "sầu", "đau", "khổ", "thất vọng", "cô đơn", "lẻ loi", "u sầu", "tủi thân", "xót xa"],
      "workout": ["năng động", "mạnh mẽ", "tập luyện", "thể dục", "workout", "gym", "energetic", "powerful"],
      "tập": ["năng động", "mạnh mẽ", "tập luyện", "thể dục", "workout", "gym", "energetic", "powerful"],
      "ballad": ["ballad", "nhẹ nhàng", "tình cảm", "romantic", "soft", "gentle"],
      "rock": ["rock", "mạnh mẽ", "powerful", "loud", "guitar"],
      "pop": ["pop", "phổ biến", "popular", "catchy"]
    };

    // Lấy danh sách từ khóa liên quan
    const keywords = moodMap[moodKeyword.toLowerCase()] || [moodKeyword];
    
    // Tạo regex pattern từ các từ khóa
    const regexPattern = keywords.join("|");
    
    // Tìm trong lyric (lyric.text)
    const songsByLyric = await Song.find({
      "lyric.text": { $regex: regexPattern, $options: "i" }
    }).limit(20);

    // Tìm trong album description
    const songsByAlbumDesc = await Song.find({
      "album.description": { $regex: regexPattern, $options: "i" }
    }).limit(20);

    // Tìm trong artist bio (cần join với artist)
    const artistsWithMood = await Artist.find({
      bio: { $regex: regexPattern, $options: "i" }
    }).limit(10);
    
    const artistIds = artistsWithMood.map(a => a.artist_id);
    const songsByArtistBio = await Song.find({
      "artist.artist_id": { $in: artistIds }
    }).limit(20);

    // Gộp tất cả và loại bỏ trùng lặp
    const allSongs = [...songsByLyric, ...songsByAlbumDesc, ...songsByArtistBio];
    const uniqueSongs = allSongs.filter((song, index, self) =>
      index === self.findIndex((s) => s.song_id === song.song_id)
    );

    return uniqueSongs.slice(0, 10);
  } catch (error) {
    console.error("Error searching songs by mood:", error);
    return [];
  }
}

// Helper function to search albums
async function searchAlbums(query) {
  try {
    // Search in albums field of artists
    const artists = await Artist.find({
      $or: [
        { "albums.title": { $regex: query, $options: "i" } },
        { name: { $regex: query, $options: "i" } },
      ],
    }).limit(5);
    
    // Extract matching albums
    let albums = [];
    artists.forEach(artist => {
      if (artist.albums && artist.albums.length > 0) {
        artist.albums.forEach(album => {
          albums.push({
            ...album.toObject(),
            artist_name: artist.name,
            artist_id: artist.artist_id,
            artist_image: artist.image_url,
          });
        });
      }
    });
    
    return albums.slice(0, 5);
  } catch (error) {
    console.error("Error searching albums:", error);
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
    let albums = [];
    let searchPerformed = false;
    let songCount = null; // For "Nghệ sĩ Y có bao nhiêu bài?" queries

    const lowerMessage = message.toLowerCase();

    // Detect greeting/chitchat (don't search for these)
    const isGreeting = /^(xin chào|chào|hello|hi|hey|how are you|bạn là ai|bạn tên gì)/i.test(message.trim());
    
    // Detect if user is asking "X là ai" or "X là gì" (asking about artist/person)
    const isWhoQuery = /(.+)\s+(là ai|là gì|who is|what is)/i.test(message);
    
    // Detect if user is specifically asking for albums
    const isAlbumQuery = /album|album mới|new album/i.test(message);
    
    // Detect if user is specifically asking for artists
    const isArtistQuery = /(ca sĩ|nghệ sĩ|artist|singer).*(hot|nổi tiếng|trending|popular)|hot.*(ca sĩ|nghệ sĩ|artist)/i.test(message);
    
    // Detect "Phát bài X" queries
    const isPlayQuery = /(phát|play|cho.*nghe|muốn nghe)\s+(bài|bài hát|song)/i.test(message);
    
    // Detect "Nghệ sĩ Y có bao nhiêu bài?" queries
    const isCountQuery = /(có bao nhiêu|bao nhiêu bài|how many|số lượng)/i.test(message);
    
    // Detect mood-based recommendations
    // Có thể là "gợi ý nhạc vui" hoặc chỉ "vui", "buồn", etc.
    const moodKeywords = /^(vui|buồn|workout|tập|ballad|rock|pop|sad|happy|energetic)$/i.test(message.trim()) ||
      /(gợi ý|recommend|suggest).*(nhạc|music|bài).*(buồn|vui|workout|tập|sad|happy|energetic|ballad|rock|pop)/i.test(message);
    const isMoodQuery = moodKeywords;
    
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
    const isShortQuery = wordCount <= 3 && !isGreeting && !isWhoQuery;

    // Handle mood query first (before other searches)
    let foundMood = null;
    if (isMoodQuery) {
      // Extract mood keyword from message
      const moodKeywords = ["vui", "buồn", "workout", "tập", "ballad", "rock", "pop", "sad", "happy", "energetic"];
      
      for (const mood of moodKeywords) {
        if (lowerMessage.includes(mood)) {
          foundMood = mood;
          break;
        }
      }
      
      if (foundMood) {
        // Search songs by mood in lyric, album description, and artist bio
        songs = await searchSongsByMood(foundMood);
        searchPerformed = true;
      }
    }
    
    // If "X là ai" query, always search (but skip if already handled mood query)
    if (!isMoodQuery && (isWhoQuery || isSearchQuery || isShortQuery || isPlayQuery || isCountQuery)) {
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

      // If asking for "album mới" or "ca sĩ hot" without specific keywords, still search
      if ((isAlbumQuery || isArtistQuery) && (!keywords || keywords.length <= 1)) {
        keywords = ""; // Empty keyword means get all
      }

      // Handle search with keywords or "X là ai" queries
      if ((keywords !== undefined && keywords.length > 1) || isWhoQuery || isCountQuery || isPlayQuery) {
        // If user asks "Nghệ sĩ Y có bao nhiêu bài?"
        if (isCountQuery) {
          // Extract artist name from query
          const countMatch = message.match(/(nghệ sĩ|ca sĩ|artist|singer)\s+(.+?)\s+(có bao nhiêu|bao nhiêu bài)/i);
          if (countMatch && countMatch[2]) {
            const artistName = countMatch[2].trim();
            songCount = await countSongsByArtist(artistName);
            artists = await searchArtists(artistName);
            if (artists.length > 0) {
              songs = await searchSongs(artistName);
            }
            searchPerformed = true;
          }
        }
        // If user asks "Phát bài X"
        else if (isPlayQuery) {
          // Extract song name from "Phát bài X"
          const playMatch = message.match(/(phát|play|cho.*nghe|muốn nghe)\s+(bài|bài hát|song)\s+(.+)/i);
          if (playMatch && playMatch[3]) {
            const songName = playMatch[3].trim();
            songs = await searchSongs(songName);
            searchPerformed = true;
          } else {
            // Fallback: try to extract song name from keywords
            songs = await searchSongs(keywords);
            searchPerformed = true;
          }
        }
        // If user asks "X là ai" - search for artists
        else if (isWhoQuery) {
          // Extract the name from "X là ai"
          const whoMatch = message.match(/(.+?)\s+(là ai|là gì|who is|what is)/i);
          if (whoMatch && whoMatch[1]) {
            const artistName = whoMatch[1].trim();
            artists = await searchArtists(artistName);
            // Also get songs from this artist if found
            if (artists.length > 0) {
              const artistSongs = await searchSongs(artistName);
              songs = artistSongs;
            }
            searchPerformed = true;
          }
        } else if (isAlbumQuery) {
          // If user asks specifically about albums, ONLY search albums
          albums = await searchAlbums(keywords);
          // Also search artists if album query (to show artist albums)
          artists = await searchArtists(keywords);
        } else if (isArtistQuery) {
          // If user asks specifically about artists, ONLY search artists
          artists = await searchArtists(keywords);
        } else {
          // Normal search: songs, artists, and albums
          songs = await searchSongs(keywords);
          artists = await searchArtists(keywords);
          albums = await searchAlbums(keywords);
          
          // IMPORTANT: If we found artists but no songs, get songs from those artists
          // BUT only if user is NOT specifically asking for artists
          if (artists.length > 0 && songs.length === 0 && !isAlbumQuery && !isArtistQuery) {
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
        }
        
        searchPerformed = true;
      }
    }

    // Get context data
    let contextData = "";

    if (searchPerformed && (songs.length > 0 || artists.length > 0 || albums.length > 0)) {
      contextData += "\n\nKết quả tìm kiếm:\n";

      if (songs.length > 0) {
        contextData += "\nBài hát:\n";
        songs.forEach((song, idx) => {
          contextData += `${idx + 1}. "${song.title}" - ${song.artist.name} (Album: ${song.album.title})\n`;
        });
      }

      if (albums.length > 0) {
        contextData += "\nAlbums:\n";
        albums.forEach((album, idx) => {
          contextData += `${idx + 1}. "${album.title}" - ${album.artist_name} (${album.release_date})\n`;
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
      isMoodQuery ||
      lowerMessage.includes("gợi ý") ||
      lowerMessage.includes("recommend") ||
      lowerMessage.includes("ngẫu nhiên") ||
      lowerMessage.includes("random") ||
      lowerMessage.includes("hot") ||
      lowerMessage.includes("trending") ||
      lowerMessage.includes("hay nhất") ||
      lowerMessage.includes("mới nhất") ||
      lowerMessage.includes("mới")
    ) {
      // If asking about albums specifically (album mới, new album)
      if (isAlbumQuery || lowerMessage.includes("album mới")) {
        const allArtists = await getAllArtists();
        allArtists.forEach(artist => {
          if (artist.albums && artist.albums.length > 0) {
            artist.albums.forEach(album => {
              albums.push({
                ...album.toObject(),
                artist_name: artist.name,
                artist_id: artist.artist_id,
                artist_image: artist.image_url,
              });
            });
          }
        });
        // Sort by release date (newest first) if available
        albums.sort((a, b) => {
          const dateA = new Date(a.release_date || 0);
          const dateB = new Date(b.release_date || 0);
          return dateB - dateA;
        });
        albums = albums.slice(0, 5); // Take first 5 albums
        contextData += "\n\nAlbums mới:\n";
        albums.forEach((album, idx) => {
          contextData += `${idx + 1}. "${album.title}" - ${album.artist_name}\n`;
        });
      } else if (isArtistQuery || (lowerMessage.includes("hot") && (lowerMessage.includes("ca sĩ") || lowerMessage.includes("nghệ sĩ")))) {
        // If asking about hot artists, get random artists
        artists = await getAllArtists();
        // Shuffle and take first 5
        artists = artists.sort(() => Math.random() - 0.5).slice(0, 5);
        contextData += "\n\nCa sĩ hot:\n";
        artists.forEach((artist, idx) => {
          contextData += `${idx + 1}. ${artist.name} - ${artist.bio}\n`;
        });
      } else if (isMoodQuery && foundMood) {
        // Mood query already handled above, just add context data
        if (songs.length > 0) {
          contextData += `\n\nGợi ý nhạc ${foundMood}:\n`;
          songs.forEach((song, idx) => {
            contextData += `${idx + 1}. "${song.title}" - ${song.artist.name}\n`;
          });
        } else {
          // If no songs found by mood, get random songs
          songs = await getRandomSongs(5);
          contextData += `\n\nKhông tìm thấy nhạc ${foundMood} phù hợp, gợi ý bài hát:\n`;
          songs.forEach((song, idx) => {
            contextData += `${idx + 1}. "${song.title}" - ${song.artist.name}\n`;
          });
        }
      } else {
        // Otherwise get random songs
        songs = await getRandomSongs(5);
        contextData += "\n\nGợi ý bài hát:\n";
        songs.forEach((song, idx) => {
          contextData += `${idx + 1}. "${song.title}" - ${song.artist.name}\n`;
        });
      }
    }

    // Build conversation context
    let conversationContext = "";
    if (conversationHistory.length > 0) {
      conversationContext = "\nLịch sử hội thoại:\n";
      conversationHistory.slice(-5).forEach((msg) => {
        conversationContext += `${msg.role === "user" ? "Người dùng" : "AI"}: ${msg.content}\n`;
      });
    }

    // Create system prompt - STRICT but show real data
    const hasSongs = songs.length > 0;
    const hasAlbums = albums.length > 0;
    const hasArtists = artists.length > 0;
    
    let dataList = "";
    let dataType = "";
    
    if (isAlbumQuery && hasAlbums) {
      dataType = "ALBUMS";
      dataList = "\n\n📋 DANH SÁCH ALBUMS CÓ SẴN (CHỈ ĐƯỢC NÓI VỀ NHỮNG ALBUMS NÀY):\n";
      albums.slice(0, 5).forEach((album, idx) => {
        dataList += `${idx + 1}. "${album.title}" - ${album.artist_name} (${new Date(album.release_date).getFullYear()})\n`;
      });
    } else if ((isArtistQuery || isWhoQuery) && hasArtists) {
      dataType = "ARTISTS";
      dataList = "\n\n📋 THÔNG TIN NGHỆ SĨ CÓ SẴN (CHỈ ĐƯỢC NÓI VỀ NGHỆ SĨ NÀY):\n";
      artists.slice(0, 3).forEach((artist, idx) => {
        dataList += `${idx + 1}. ${artist.name} - ${artist.bio || "Nghệ sĩ nổi tiếng"}\n`;
        if (artist.albums && artist.albums.length > 0) {
          dataList += `   Albums: ${artist.albums.map((a) => a.title).join(", ")}\n`;
        }
      });
      // If there are songs from this artist, add them too
      if (hasSongs && songs.length > 0) {
        dataList += `\n📀 Bài hát của nghệ sĩ:\n`;
        songs.slice(0, 5).forEach((song, idx) => {
          dataList += `${idx + 1}. "${song.title}"\n`;
        });
      }
    } else if (hasSongs) {
      dataType = "SONGS";
      dataList = "\n\n📋 DANH SÁCH BÀI HÁT CÓ SẴN (CHỈ ĐƯỢC NÓI VỀ NHỮNG BÀI NÀY):\n";
      songs.slice(0, 5).forEach((song, idx) => {
        dataList += `${idx + 1}. "${song.title}" - ${song.artist.name}\n`;
      });
    }
    
    // Build system prompt with strict rules
    let systemPrompt = `Bạn là trợ lý âm nhạc của ứng dụng X.

NHIỆM VỤ CỦA BẠN:
- Trả lời mọi câu hỏi liên quan đến bài hát, nghệ sĩ, album, playlist
- CHỈ sử dụng dữ liệu có trong hệ thống của ứng dụng
- KHÔNG được tự bịa, KHÔNG được dựa vào dữ liệu bên ngoài (Google, Wikipedia, Spotify...)

QUY TẮC CHI TIẾT:

1. CHỈ SỬ DỤNG DỮ LIỆU NỘI BỘ:
${dataList ? `- CHỈ được nói về dữ liệu có trong DANH SÁCH bên dưới
- TUYỆT ĐỐI KHÔNG tự tạo tên bài hát, album, hoặc nghệ sĩ khác
- Phải viết CHÍNH XÁC tên từ danh sách
- Nếu người dùng hỏi về bài hát không có trong danh sách → trả lời: "Bài hát này hiện không có trong dữ liệu của chúng tôi."` : `- Nếu người dùng hỏi về bài hát, album, hoặc nghệ sĩ không có trong hệ thống → trả lời: "Bài hát này hiện không có trong dữ liệu của chúng tôi." (hoặc tương tự cho album/nghệ sĩ)
- KHÔNG được suy đoán, KHÔNG được tưởng tượng thông tin`}

2. XỬ LÝ CÁC LOẠI CÂU HỎI:
- "Phát bài X" → Tìm bài hát trong danh sách, nếu có thì trả lời có thể phát, nếu không thì dùng câu trả lời mặc định
- "Nghệ sĩ Y có bao nhiêu bài?" → Đếm số bài hát của nghệ sĩ từ dữ liệu nội bộ${songCount !== null ? ` (Hiện tại: ${songCount} bài)` : ""}
- "Gợi ý nhạc buồn/vui/workout..." → Gợi ý từ dữ liệu có sẵn (nếu không có phân loại mood thì trả về bài hát ngẫu nhiên)

3. KHI TRẢ LỜI:
- Ngắn gọn
- Chính xác theo dữ liệu app
- Có thể trả về đúng cấu trúc JSON nếu app cần

${dataList ? `\n${dataList}` : ""}

${songCount !== null && artists.length > 0 ? `\n📊 THÔNG TIN ĐẾM BÀI HÁT:\nNghệ sĩ "${artists[0].name}" có ${songCount} bài hát trong hệ thống.\n` : ""}

Câu hỏi của người dùng: ${message}

Hãy trả lời ngắn gọn, chính xác, chỉ dựa trên dữ liệu nội bộ:`;

    // If no data but user asked for specific type, give clear message
    if ((isAlbumQuery && !hasAlbums) || (isArtistQuery && !hasArtists) || (isWhoQuery && !hasArtists) || (isPlayQuery && !hasSongs) || (isCountQuery && !hasArtists)) {
      if (isPlayQuery && !hasSongs) {
        // Extract song name from "Phát bài X"
        const playMatch = message.match(/(phát|play|cho.*nghe|muốn nghe)\s+(bài|bài hát|song)\s+(.+)/i);
        const songName = playMatch && playMatch[3] ? playMatch[3].trim() : "";
        systemPrompt = `Bạn là trợ lý âm nhạc của ứng dụng X. Người dùng yêu cầu "Phát bài ${songName}" nhưng bài hát này không có trong dữ liệu của hệ thống. Hãy trả lời chính xác: "Bài hát này hiện không có trong dữ liệu của chúng tôi."`;
      } else if (isCountQuery && !hasArtists) {
        const countMatch = message.match(/(nghệ sĩ|ca sĩ|artist|singer)\s+(.+?)\s+(có bao nhiêu|bao nhiêu bài)/i);
        const artistName = countMatch && countMatch[2] ? countMatch[2].trim() : "";
        systemPrompt = `Bạn là trợ lý âm nhạc của ứng dụng X. Người dùng hỏi về số lượng bài hát của nghệ sĩ "${artistName}" nhưng nghệ sĩ này không có trong hệ thống. Hãy trả lời: "Nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."`;
      } else if (isAlbumQuery) {
        systemPrompt = `Bạn là trợ lý âm nhạc của ứng dụng X. Người dùng hỏi về album nhưng không tìm thấy albums nào trong hệ thống. Hãy trả lời: "Album này hiện không có trong dữ liệu của chúng tôi."`;
      } else if (isArtistQuery) {
        systemPrompt = `Bạn là trợ lý âm nhạc của ứng dụng X. Người dùng hỏi về nghệ sĩ nhưng không tìm thấy nghệ sĩ nào trong hệ thống. Hãy trả lời: "Nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."`;
      } else if (isWhoQuery) {
        // Extract name from "X là ai"
        const whoMatch = message.match(/(.+?)\s+(là ai|là gì|who is|what is)/i);
        const name = whoMatch && whoMatch[1] ? whoMatch[1].trim() : "";
        systemPrompt = `Bạn là trợ lý âm nhạc của ứng dụng X. Người dùng hỏi "${name} là ai" nhưng không tìm thấy nghệ sĩ nào tên "${name}" trong hệ thống. Hãy trả lời: "Nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."`;
      }
    }

    // Generate AI response using Groq (Llama)
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant", // Nhanh và thông minh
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
      temperature: 0.7, // Tăng lên để tự nhiên hơn, nhưng vẫn kiểm soát được
      max_tokens: 300, // Đủ để trả lời tự nhiên và đầy đủ
    });
    
    let aiMessage = completion.choices[0].message.content;
    
    // VALIDATION: Check if AI mentions data not in our database
    if (isAlbumQuery && albums.length > 0) {
      // Validate albums
      const realAlbumTitles = albums.map(a => a.title.toLowerCase());
      const realAlbumArtists = albums.map(a => a.artist_name.toLowerCase());
      
      const quotedTexts = aiMessage.match(/["'"]([^"'"]+)["'"]/g) || [];
      let hasInvalidData = false;
      
      for (const quoted of quotedTexts) {
        const cleanText = quoted.replace(/["'"]/g, '').toLowerCase();
        if (!realAlbumTitles.some(title => title.includes(cleanText) || cleanText.includes(title))) {
          hasInvalidData = true;
          break;
        }
      }
      
      if (hasInvalidData) {
        const albumNames = albums.slice(0, 3).map(a => `"${a.title}" - ${a.artist_name}`).join(", ");
        aiMessage = `Tôi tìm thấy những albums mới: ${albumNames}. Hãy bấm vào bên dưới để xem chi tiết! 💿`;
      }
    } else if (isArtistQuery && artists.length > 0) {
      // Validate artists
      const realArtistNames = artists.map(a => a.name.toLowerCase());
      
      let hasInvalidData = false;
      for (const artist of artists) {
        const artistNameLower = artist.name.toLowerCase();
        if (!aiMessage.toLowerCase().includes(artistNameLower)) {
          // Check if AI mentioned other artists not in our list
          const mentionedNames = aiMessage.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b/g) || [];
          for (const mentioned of mentionedNames) {
            if (!realArtistNames.some(name => name.includes(mentioned.toLowerCase()) || mentioned.toLowerCase().includes(name))) {
              hasInvalidData = true;
              break;
            }
          }
        }
      }
      
      if (hasInvalidData) {
        const artistNames = artists.slice(0, 3).map(a => a.name).join(", ");
        aiMessage = `Tôi tìm thấy những ca sĩ hot: ${artistNames}. Hãy bấm vào bên dưới để xem chi tiết! 🎤`;
      }
    } else if (songs.length > 0) {
      // Validate songs
      const realSongTitles = songs.map(s => s.title.toLowerCase());
      const realArtistNames = songs.map(s => s.artist.name.toLowerCase());
      
      const quotedTexts = aiMessage.match(/["'"]([^"'"]+)["'"]/g) || [];
      let hasInvalidSong = false;
      
      for (const quoted of quotedTexts) {
        const cleanText = quoted.replace(/["'"]/g, '').toLowerCase();
        if (!realSongTitles.some(title => title.includes(cleanText) || cleanText.includes(title))) {
          hasInvalidSong = true;
          break;
        }
      }
      
      if (hasInvalidSong) {
        const songNames = songs.slice(0, 3).map(s => `"${s.title}" - ${s.artist.name}`).join(", ");
        aiMessage = `Tôi tìm thấy những bài hát hay: ${songNames}. Hãy bấm vào bên dưới để nghe! 🎵`;
      }
    }
    
    // Safety check: If no results at all
    if (songs.length === 0 && artists.length === 0 && albums.length === 0) {
      // If user is searching but found nothing, show clear message
      if (searchPerformed) {
        if (isPlayQuery) {
          aiMessage = "Bài hát này hiện không có trong dữ liệu của chúng tôi.";
        } else if (isCountQuery) {
          aiMessage = "Nghệ sĩ này hiện không có trong dữ liệu của chúng tôi.";
        } else if (isAlbumQuery) {
          aiMessage = "Album này hiện không có trong dữ liệu của chúng tôi.";
        } else if (isArtistQuery || isWhoQuery) {
          aiMessage = "Nghệ sĩ này hiện không có trong dữ liệu của chúng tôi.";
        } else {
          aiMessage = "Bài hát này hiện không có trong dữ liệu của chúng tôi.";
        }
      } else if (!isGreeting && !dataList) {
        // If no search performed and no data, allow natural conversation
        // Don't override AI message, let it respond naturally
      }
    }
    
    // Handle count query response
    if (isCountQuery && songCount !== null && artists.length > 0) {
      // Override AI message with exact count
      aiMessage = `Nghệ sĩ ${artists[0].name} có ${songCount} bài hát trong hệ thống của chúng tôi.`;
    }

    // Prepare response data
    // If specific query type, only return that type
    const responseData = {
      message: aiMessage,
      songs: (isAlbumQuery || isArtistQuery) ? [] : songs.map((song) => ({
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
      albums: albums.map((album) => ({
        album_id: album.album_id,
        title: album.title,
        artist_name: album.artist_name,
        artist_id: album.artist_id,
        artist_image: album.artist_image,
        release_date: album.release_date,
        description: album.description || "",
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

