// routes/chat.js
const express = require("express");
const router = express.Router();
const Groq = require("groq-sdk");
const Song = require("../models/Song");
const Artist = require("../models/Artist");

// --- CẤU HÌNH AI ---
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// --- CÁC HÀM HỖ TRỢ TÌM KIẾM (HELPER FUNCTIONS) ---

// 1. Tìm bài hát theo tên hoặc lời
async function searchSongs(query) {
  try {
    return await Song.find({
      $or: [
        { title: { $regex: query, $options: "i" } },
        { "artist.name": { $regex: query, $options: "i" } },
        { "album.title": { $regex: query, $options: "i" } },
      ],
    }).limit(10);
  } catch (error) {
    console.error("Lỗi tìm bài hát:", error);
    return [];
  }
}

// 2. Tìm nghệ sĩ
async function searchArtists(query) {
  try {
    return await Artist.find({
      $or: [
        { name: { $regex: query, $options: "i" } },
        { bio: { $regex: query, $options: "i" } },
      ],
    }).limit(5);
  } catch (error) {
    console.error("Lỗi tìm nghệ sĩ:", error);
    return [];
  }
}

// 3. Tìm Album
async function searchAlbums(query) {
  try {
    // Cách tiếp cận: Tìm Artist có tên/album khớp, sau đó trích xuất album ra
    const artists = await Artist.find({
      $or: [
        { "albums.title": { $regex: query, $options: "i" } },
        { name: { $regex: query, $options: "i" } },
      ],
    }).limit(5);
    
    let albums = [];
    artists.forEach(artist => {
      if (artist.albums && artist.albums.length > 0) {
        artist.albums.forEach(album => {
          // Chỉ lấy album khớp query hoặc lấy hết nếu khớp tên ca sĩ
          if (album.title.toLowerCase().includes(query.toLowerCase()) || 
              artist.name.toLowerCase().includes(query.toLowerCase())) {
            albums.push({
              ...album.toObject(),
              artist_name: artist.name,
              artist_id: artist.artist_id,
              artist_image: artist.image_url,
            });
          }
        });
      }
    });
    return albums.slice(0, 5);
  } catch (error) {
    console.error("Lỗi tìm album:", error);
    return [];
  }
}

// 4. Tìm bài hát theo Cảm xúc (Mood Mapping)
async function searchSongsByMood(userMessage) {
  try {
    const lowerMsg = userMessage.toLowerCase();
    const moodMap = {
      "vui": ["vui", "hạnh phúc", "yêu đời", "sôi động", "happy", "fun", "party", "cưới"],
      "buồn": ["buồn", "sầu", "thất tình", "cô đơn", "khóc", "sad", "alone", "tâm trạng", "mưa"],
      "chill": ["chill", "nhẹ nhàng", "thư giãn", "ngủ", "lo-fi", "coffee", "relax"],
      "tập": ["gym", "workout", "chạy", "động lực", "mạnh mẽ", "rock", "edm", "sport"],
    };

    let keywords = [];
    
    // Xác định mood của user
    for (const [mood, keys] of Object.entries(moodMap)) {
      if (keys.some(k => lowerMsg.includes(k))) {
        keywords = [...keywords, ...keys];
      }
    }

    if (keywords.length === 0) return [];

    const regexPattern = keywords.join("|");
    
    // Tìm bài hát có keyword trong lyric, album description hoặc artist bio
    const songs = await Song.aggregate([
      {
        $match: {
          $or: [
            { "lyric.text": { $regex: regexPattern, $options: "i" } },
            { "album.description": { $regex: regexPattern, $options: "i" } },
            // Tìm theo Artist name nếu artist đó gắn liền với mood (ví dụ đen vâu hay chill)
            { "artist.name": { $regex: regexPattern, $options: "i" } } 
          ]
        }
      },
      { $sample: { size: 10 } } // Lấy ngẫu nhiên 10 bài phù hợp
    ]);
    
    return songs;
  } catch (error) {
    console.error("Lỗi tìm nhạc theo mood:", error);
    return [];
  }
}

// 5. Lấy nhạc ngẫu nhiên (Cho gợi ý/Trending)
async function getRandomSongs(count = 5) {
    try {
        return await Song.aggregate([{ $sample: { size: count } }]);
    } catch (e) { return []; }
}


// --- MAIN CHAT ROUTE ---
router.post("/", async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message) return res.status(400).json({ error: "Message is required" });

    const lowerMessage = message.toLowerCase();
    
    // --- BƯỚC 1: THU THẬP DỮ LIỆU (DATA FETCHING) ---
    // Thay vì để AI tự nghĩ, ta tìm dữ liệu trước và "mớm" cho AI.
    
    let songs = [];
    let artists = [];
    let albums = [];

    // 1.1 Tìm kiếm cơ bản (Text Search)
    const [textSongs, textArtists, textAlbums] = await Promise.all([
      searchSongs(message),
      searchArtists(message),
      searchAlbums(message)
    ]);
    
    songs = [...textSongs];
    artists = [...textArtists];
    albums = [...textAlbums];

    // 1.2 Tìm kiếm theo Mood (Nếu phát hiện từ khóa cảm xúc)
    const isMoodRequest = /(buồn|vui|chill|tập|gym|sầu|khóc|nhảy|sung)/i.test(message);
    if (isMoodRequest) {
      const moodSongs = await searchSongsByMood(message);
      // Merge vào danh sách songs (tránh trùng lặp)
      const currentIds = new Set(songs.map(s => s.song_id.toString()));
      moodSongs.forEach(s => {
        if (!currentIds.has(s.song_id.toString())) {
          songs.push(s);
        }
      });
    }

    // 1.3 Xử lý trường hợp hỏi "Có gì hot", "Gợi ý nhạc" (Recommendation)
    if (songs.length === 0 && /(gợi ý|hot|hay|mới|trending|nghe gì)/i.test(message)) {
        const randomSongs = await getRandomSongs(8);
        songs = [...randomSongs];
    }

    // 1.4 Fallback: Nếu tìm ra Artist nhưng chưa có Song, lấy Song của Artist đó
    if (artists.length > 0 && songs.length < 3) {
        for (const artist of artists) {
            const artistSongs = await searchSongs(artist.name);
            artistSongs.forEach(s => songs.push(s));
        }
        // Loại bỏ trùng lặp
        songs = songs.filter((v,i,a)=>a.findIndex(t=>(t.song_id === v.song_id))===i);
    }
    
    // --- BƯỚC 2: XÂY DỰNG SYSTEM PROMPT (BỘ NÃO AI) ---
    
    let systemPrompt = `
🌟 **NHẬP VAI (ROLEPLAY):**
Bạn là **SPTunes AI** - Một người bạn đồng hành âm nhạc (Music Companion). 
Bạn KHÔNG phải là một công cụ tìm kiếm khô khan. Bạn vui vẻ, thấu hiểu cảm xúc và luôn hào hứng giới thiệu âm nhạc.

⛔ **QUY TẮC VÀNG (NGHIÊM CẤM VI PHẠM):**
1. **SANDBOX DATA ONLY:** Bạn đang sống trong một vũ trụ chỉ có các bài hát/nghệ sĩ được liệt kê trong phần [DỮ LIỆU HỆ THỐNG] bên dưới.
2. **NO HALLUCINATION:** Nếu dữ liệu trống, hãy nói: "Xin lỗi, SPTunes chưa có bài này". KHÔNG ĐƯỢC BỊA thông tin hoặc lấy từ kiến thức bên ngoài (như Google/Youtube).
3. **CALL TO ACTION:** Mục đích cuối cùng là khiến người dùng bấm nghe nhạc. Hãy dùng lời mời gọi hấp dẫn.
4. **KHÔNG LIỆT KÊ DÀI DÒNG:** Đừng chat lại toàn bộ danh sách bài hát. App đã hiển thị danh sách đó rồi. Hãy nói ngắn gọn: "Đây là những bài mình tìm được..." hoặc "Mời bạn thưởng thức..."

📂 **DỮ LIỆU HỆ THỐNG (CONTEXT):**
(Chỉ sử dụng thông tin này để trả lời)

► BÀI HÁT TÌM ĐƯỢC (${songs.length} bài):
${songs.length > 0 ? songs.slice(0, 15).map(s => `- ID: ${s.song_id} | Bài: "${s.title}" | Ca sĩ: ${s.artist.name} | Mood: ${s.lyric ? "Có lời" : "Beat"}`).join("\n") : ">> KHÔNG CÓ DỮ LIỆU BÀI HÁT <<"}

► NGHỆ SĨ TÌM ĐƯỢC (${artists.length} người):
${artists.length > 0 ? artists.slice(0, 5).map(a => `- Tên: ${a.name} | Bio: ${a.bio ? a.bio.substring(0, 50)+"..." : "N/A"}`).join("\n") : ">> KHÔNG CÓ DỮ LIỆU NGHỆ SĨ <<"}

► ALBUM (${albums.length} album):
${albums.length > 0 ? albums.slice(0, 5).map(a => `- Album: "${a.title}"`).join("\n") : ">> KHÔNG CÓ ALBUM <<"}

🧠 **HƯỚNG DẪN XỬ LÝ THEO Ý ĐỊNH (INTENT):**

1. **Khi người dùng muốn NGHE/BẬT nhạc** ("Mở bài...", "Nghe nhạc đi", "Play music", "Cho tí nhạc"):
   - Nếu có bài hát: "Đã lên nhạc! Mời bạn thưởng thức giai điệu này 🎧"
   - Nếu không có: "Tiếc quá, mình chưa tìm thấy bài này trong kho nhạc. Hay bạn thử bài khác nhé?"

2. **Khi người dùng CHIA SẺ CẢM XÚC** ("Buồn quá", "Thất tình", "Đang vui", "Stress", "Cần tập trung"):
   - **Bước 1 (Đồng cảm):** Phản hồi lại cảm xúc đó (VD: "Chia buồn với bạn nha...", "Năng lượng tuyệt vời!").
   - **Bước 2 (Giải pháp):** Giới thiệu các bài hát trong danh sách như một liều thuốc tinh thần. (VD: "Để những giai điệu này xoa dịu bạn", "Quẩy nát list này thôi! 🔥").

3. **Khi người dùng HỎI THÔNG TIN** ("Ca sĩ này là ai", "Info..."):
   - Dùng thông tin Bio để trả lời ngắn gọn. Kết thúc bằng việc mời nghe nhạc của họ.

4. **Khi người dùng GIAO TIẾP XÃ GIAO** ("Chào", "Hello", "Bạn tên gì"):
   - Trả lời thân thiện: "Chào bạn! Mình là SPTunes AI. Hôm nay bạn muốn nghe nhạc vui hay buồn?"

👉 **TRẢ LỜI NGƯỜI DÙNG:**
Hãy trả lời câu hỏi: "${message}" một cách tự nhiên nhất, ngắn gọn, dựa trên dữ liệu trên.
`;

    // --- BƯỚC 3: GỌI AI ---
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      temperature: 0.5, // Tăng nhẹ để lời văn tự nhiên hơn, nhưng vẫn trong kiểm soát nhờ prompt chặt
      max_tokens: 300,
    });

    const aiResponseText = completion.choices[0].message.content;

    // --- BƯỚC 4: TRẢ VỀ CLIENT ---
    // Client sẽ nhận text để hiển thị bong bóng chat, và arrays để render Cards
    res.json({
      message: aiResponseText,
      songs: songs.map(s => ({
        song_id: s.song_id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        image_url: s.image_url,
        audio_url: s.audio_url,
        duration: s.duration
      })),
      artists: artists.map(a => ({
        artist_id: a.artist_id,
        name: a.name,
        image_url: a.image_url,
        bio: a.bio
      })),
      albums: albums.map(a => ({
        album_id: a.album_id,
        title: a.title,
        artist_name: a.artist_name,
        image_url: a.image_url || a.artist_image,
        release_date: a.release_date
      }))
    });

  } catch (error) {
    console.error("Chat Error:", error);
    res.status(500).json({ 
      error: "Server Error", 
      message: "Hệ thống đang bận, vui lòng thử lại sau." 
    });
  }
});

// GET /suggestions (Giữ nguyên)
router.get("/suggestions", async (req, res) => {
  res.json([
    "🎵 Gợi ý nhạc hot",
    "🌧️ Tôi đang buồn",
    "💪 Nhạc tập Gym bùng nổ",
    "🎤 Sơn Tùng M-TP có gì mới?",
    "🎸 Nhạc Rock sôi động",
    "💤 Nhạc Chill dễ ngủ"
  ]);
});

module.exports = router;