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

    // Đơn giản hóa tối đa: Chỉ tìm kiếm dữ liệu, để AI tự phân tích và xử lý mọi thứ
    const isGreeting = /^(xin chào|chào|hello|hi|hey|how are you)/i.test(message.trim());
    
    // Tìm kiếm tất cả dữ liệu có thể liên quan (songs, artists, albums, và tất cả dữ liệu hệ thống)
    const [songs, artists, albums, allSongs, allArtists] = await Promise.all([
      isGreeting ? [] : searchSongs(message),
      isGreeting ? [] : searchArtists(message),
      isGreeting ? [] : searchAlbums(message),
      getAllSongs(),
      getAllArtists(),
    ]);
    
    // Nếu có từ khóa cảm xúc, tìm thêm theo mood và merge vào songs
    const moodKeywords = ["vui", "buồn", "workout", "tập", "ballad", "rock", "pop", "sad", "happy", "energetic"];
    const hasMoodKeyword = moodKeywords.some(mood => message.toLowerCase().includes(mood)) || 
      /(tôi|em|mình).*(buồn|vui|sad|happy)/i.test(message);
    
    if (hasMoodKeyword && !isGreeting) {
      const moodSongs = await searchSongsByMood(
        moodKeywords.find(m => message.toLowerCase().includes(m)) || 
        (message.toLowerCase().includes("buồn") || message.toLowerCase().includes("sad") ? "buồn" : "vui")
      );
      const existingIds = new Set(songs.map(s => s.song_id));
      moodSongs.forEach(song => !existingIds.has(song.song_id) && songs.push(song));
    }
    
    // Nếu hỏi về số lượng bài hát, lấy thêm songs của artist đó để AI tự đếm
    const countMatch = message.match(/(nghệ sĩ|ca sĩ|artist|singer)\s+(.+?)\s+(có bao nhiêu|bao nhiêu bài)/i);
    if (countMatch?.[2] && artists.length === 0) {
      const artistName = countMatch[2].trim();
      const foundArtists = await searchArtists(artistName);
      if (foundArtists.length > 0) {
        artists.push(...foundArtists);
        // Lấy tất cả songs của artist để AI tự đếm
        const artistSongs = await searchSongs(artistName);
        const existingIds = new Set(songs.map(s => s.song_id));
        artistSongs.forEach(song => !existingIds.has(song.song_id) && songs.push(song));
      }
    }

    // Tạo system prompt chi tiết bằng ngôn ngữ tự nhiên - để AI tự hiểu và xử lý
    let systemPrompt = `Bạn là trợ lý âm nhạc thông minh của ứng dụng X. Bạn giúp người dùng tìm kiếm và khám phá âm nhạc.

QUAN TRỌNG: Bạn CHỈ được sử dụng dữ liệu có trong hệ thống của ứng dụng. KHÔNG được tự bịa, KHÔNG được dựa vào dữ liệu bên ngoài (Google, Wikipedia, Spotify...).

CÁCH BẠN XỬ LÝ CÁC LOẠI CÂU HỎI:

1. KHI NGƯỜI DÙNG HỎI VỀ BẠN ("Bạn là ai", "Giới thiệu bản thân", "Bạn tên gì"):
   → Hãy giới thiệu bạn là trợ lý âm nhạc của ứng dụng X, bạn có thể giúp tìm kiếm bài hát, nghệ sĩ, album, và gợi ý nhạc theo tâm trạng. Trả lời thân thiện, ngắn gọn.

2. KHI NGƯỜI DÙNG BÀY TỎ CẢM XÚC ("Tôi buồn quá", "Em vui", "Mình buồn"):
   → Hãy thể hiện sự đồng cảm, thân thiện. Sau đó gợi ý nhạc phù hợp với tâm trạng của họ từ danh sách bài hát có sẵn. Nếu không tìm thấy nhạc phù hợp, có thể gợi ý bài hát ngẫu nhiên.

3. KHI NGƯỜI DÙNG YÊU CẦU PHÁT BÀI HÁT ("Phát bài X", "Cho tôi nghe bài Y"):
   → Tìm bài hát trong danh sách có sẵn. Nếu có, trả lời có thể phát bài đó. Nếu không có, trả lời: "Bài hát này hiện không có trong dữ liệu của chúng tôi."

4. KHI NGƯỜI DÙNG HỎI VỀ NGHỆ SĨ ("X là ai", "Nghệ sĩ Y có bao nhiêu bài"):
   → Tìm nghệ sĩ trong danh sách có sẵn. Nếu có, cung cấp thông tin về nghệ sĩ đó (tên, bio). 
   → Nếu được hỏi về số lượng bài hát, hãy ĐẾM số bài hát của nghệ sĩ đó từ danh sách bài hát có sẵn ở trên và trả lời chính xác số lượng (ví dụ: "Nghệ sĩ X có Y bài hát").
   → Nếu không có, trả lời: "Nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."

5. KHI NGƯỜI DÙNG GỢI Ý NHẠC THEO TÂM TRẠNG ("Gợi ý nhạc vui", "Nhạc buồn", chỉ "Vui", "Buồn", hoặc bày tỏ cảm xúc như "Tôi buồn"):
   → TỰ NHẬN DIỆN tâm trạng từ câu hỏi (vui, buồn, workout, ballad, rock, pop...).
   → Tìm bài hát phù hợp với tâm trạng đó từ danh sách có sẵn. Ưu tiên các bài hát có từ khóa liên quan trong lyric, album description, hoặc artist bio.
   → Nếu không tìm thấy nhạc phù hợp, có thể gợi ý bài hát ngẫu nhiên từ hệ thống.

6. KHI NGƯỜI DÙNG TÌM KIẾM BÀI HÁT/NGHỆ SĨ/ALBUM:
   → Tìm trong danh sách có sẵn. Nếu có, giới thiệu các kết quả tìm được. Nếu không có, trả lời: "Bài hát/nghệ sĩ/album này hiện không có trong dữ liệu của chúng tôi."

DỮ LIỆU CÓ SẴN TRONG HỆ THỐNG:

${songs.length > 0 ? `\n📀 BÀI HÁT TÌM ĐƯỢC (${songs.length} bài):\n${songs.slice(0, 10).map((song, idx) => `${idx + 1}. "${song.title}" - ${song.artist.name}${song.album ? ` (Album: ${song.album.title})` : ""}`).join("\n")}\n` : ""}

${artists.length > 0 ? `\n🎤 NGHỆ SĨ TÌM ĐƯỢC (${artists.length} nghệ sĩ):\n${artists.slice(0, 5).map((artist, idx) => `${idx + 1}. ${artist.name}${artist.bio ? ` - ${artist.bio}` : ""}${artist.albums && artist.albums.length > 0 ? ` (${artist.albums.length} albums)` : ""}`).join("\n")}\n` : ""}

${albums.length > 0 ? `\n💿 ALBUM TÌM ĐƯỢC (${albums.length} album):\n${albums.slice(0, 5).map((album, idx) => `${idx + 1}. "${album.title}" - ${album.artist_name || "Unknown"}`).join("\n")}\n` : ""}

${countMatch?.[2] && artists.length > 0 ? `\n📊 LƯU Ý: Người dùng hỏi về số lượng bài hát của nghệ sĩ "${artists[0].name}". Hãy đếm số bài hát của nghệ sĩ này từ danh sách bài hát có sẵn ở trên và trả lời chính xác số lượng.\n` : ""}

${allSongs.length > 0 ? `\n💡 LƯU Ý: Hệ thống có tổng cộng ${allSongs.length} bài hát và ${allArtists.length} nghệ sĩ. Nếu không tìm thấy kết quả phù hợp, bạn có thể gợi ý bài hát ngẫu nhiên từ hệ thống.\n` : ""}

Câu hỏi của người dùng: "${message}"

Hãy phân tích câu hỏi và trả lời một cách tự nhiên, thân thiện, CHỈ dựa trên dữ liệu có sẵn ở trên. Nếu không có dữ liệu phù hợp, hãy trả lời lịch sự rằng không tìm thấy trong hệ thống.`;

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

