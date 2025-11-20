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

// --- CÁC HÀM HỖ TRỢ (HELPER FUNCTIONS) ---

// 1. Tìm bài hát chính xác (ưu tiên exact match)
async function searchExactSong(query) {
  try {
    const lowerQuery = query.toLowerCase().trim();
    // Tìm exact match trước
    let exactMatch = await Song.findOne({
      title: { $regex: `^${query}$`, $options: "i" }
    });
    if (exactMatch) return [exactMatch];
    
    // Nếu không có exact match, tìm bài có title chứa query (không case sensitive)
    let containsMatch = await Song.find({
      title: { $regex: query, $options: "i" }
    }).limit(5);
    
    // Sắp xếp theo độ khớp: bài nào có title bắt đầu bằng query sẽ ưu tiên hơn
    containsMatch.sort((a, b) => {
      const aTitle = a.title.toLowerCase();
      const bTitle = b.title.toLowerCase();
      const aStarts = aTitle.startsWith(lowerQuery);
      const bStarts = bTitle.startsWith(lowerQuery);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return aTitle.localeCompare(bTitle);
    });
    
    return containsMatch.slice(0, 1); // Chỉ trả về 1 bài
  } catch (e) { return []; }
}

// 2. Tìm bài hát (Title, Artist, Album, Lyric) - tìm nhiều kết quả
async function searchSongs(query) {
  try {
    return await Song.find({
      $or: [
        { title: { $regex: query, $options: "i" } },
        { "artist.name": { $regex: query, $options: "i" } },
        { "album.title": { $regex: query, $options: "i" } },
        // Tìm trong cả lyric nếu người dùng gõ lời bài hát
        { "lyric.text": { $regex: query, $options: "i" } } 
      ],
    }).limit(10);
  } catch (e) { return []; }
}

// 3. Tìm nghệ sĩ
async function searchArtists(query) {
  try {
    return await Artist.find({
      $or: [
        { name: { $regex: query, $options: "i" } },
        { bio: { $regex: query, $options: "i" } }, // Tìm trong tiểu sử
      ],
    }).limit(5);
  } catch (e) { return []; }
}

// 4. Tìm Album (Logic cải tiến)
async function searchAlbums(query) {
  try {
    // Tìm các Artist có tên khớp query HOẶC có album tên khớp query
    const artists = await Artist.find({
        $or: [
            { name: { $regex: query, $options: "i" } },
            { "albums.title": { $regex: query, $options: "i" } }
        ]
    }).limit(10);

    let foundAlbums = [];
    
    artists.forEach(artist => {
        if(artist.albums && artist.albums.length > 0) {
            artist.albums.forEach(album => {
                // Logic: Lấy album nếu Tên Album khớp query HOẶC Tên Ca Sĩ khớp query
                // (Ví dụ: gõ "Jack" thì hiện album của Jack Johnson)
                const matchTitle = album.title.toLowerCase().includes(query.toLowerCase());
                const matchArtist = artist.name.toLowerCase().includes(query.toLowerCase());

                if (matchTitle || matchArtist) {
                    foundAlbums.push({
                        ...album.toObject(),
                        artist_name: artist.name,
                        artist_id: artist.artist_id,
                        artist_image: artist.image_url,
                    });
                }
            });
        }
    });
    return foundAlbums.slice(0, 5);
  } catch (e) { return []; }
}

// 5. Tìm theo Cảm xúc/Mood (Lyric, Description, Bio)
async function searchSongsByMood(userMessage) {
  try {
    const lowerMsg = userMessage.toLowerCase();
    const moodMap = {
      "vui": ["vui", "hạnh phúc", "yêu đời", "sôi động", "happy", "party", "lên"],
      "buồn": ["buồn", "sầu", "thất tình", "cô đơn", "khóc", "sad", "alone", "tâm trạng"],
      "chill": ["chill", "nhẹ nhàng", "thư giãn", "ngủ", "lo-fi", "coffee", "mưa"],
      "tập": ["gym", "workout", "chạy", "động lực", "mạnh mẽ", "rock", "edm", "sung"],
    };

    let keywords = [];
    for (const [mood, keys] of Object.entries(moodMap)) {
      if (keys.some(k => lowerMsg.includes(k))) keywords.push(...keys);
    }

    if (keywords.length === 0) return [];

    const regexPattern = keywords.join("|");
    
    // Aggregation tìm kiếm sâu
    return await Song.aggregate([
      {
        $match: {
          $or: [
            { "lyric.text": { $regex: regexPattern, $options: "i" } },
            { "album.description": { $regex: regexPattern, $options: "i" } },
            { "artist.bio": { $regex: regexPattern, $options: "i" } } // Tìm cả trong bio ca sĩ (VD: ca sĩ chuyên hát nhạc buồn)
          ]
        }
      },
      { $sample: { size: 10 } }
    ]);
  } catch (e) { return []; }
}

// 6. Hàm Lấy bài hát theo Artist ID (chính xác)
async function getSongsByArtistId(artistId) {
  try {
    return await Song.find({ "artist.artist_id": artistId }).limit(20);
  } catch (e) { return []; }
}

// 7. Hàm Lấy Random (Dùng cho "Hot", "Mới", "Gợi ý")
async function getRandomData(model, count = 5) {
    try {
        return await model.aggregate([{ $sample: { size: count } }]);
    } catch (e) { return []; }
}

// --- MAIN ROUTE ---
router.post("/", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "Message required" });

    const lowerMessage = message.toLowerCase();
    
    // --- BƯỚC 1: PHÂN TÍCH & LẤY DỮ LIỆU (DATA FETCHING) ---
    // Logic: Xác định xem user đang tìm "Đích danh" hay tìm "Gợi ý/Hot"
    
    let songs = [];
    let artists = [];
    let albums = [];
    let systemNote = ""; // Ghi chú gửi cho AI biết ngữ cảnh

    const isGreeting = /^(xin chào|chào|hello|hi|alo)/i.test(message);
    const isHotOrNew = /(hot|mới|new|trending|hay nhất|gợi ý|top)/i.test(message);
    const isAlbumRequest = /(album|đĩa)/i.test(message);
    const isArtistRequest = /(nghệ sĩ|ca sĩ|artist|singer)/i.test(message);
    const isPlayRequest = /(mở|bật|play|nghe)/i.test(message);
    const isSongRequest = /(bài nhạc|bài hát|bai nhac|bai hat|song|track)/i.test(message);

    // CASE 1: User hỏi "Album hot", "Album mới" -> Lấy Random Album
    if (isAlbumRequest && isHotOrNew) {
        // Lấy 5 Artist ngẫu nhiên rồi map ra album của họ (hoặc query Album model nếu bạn có model Album riêng)
        // Ở đây giả sử Album nằm trong Artist
        const randomArtists = await getRandomData(Artist, 10);
        randomArtists.forEach(art => {
            if(art.albums?.length) {
                art.albums.forEach(alb => albums.push({
                    ...alb, artist_name: art.name, artist_image: art.image_url
                }));
            }
        });
        albums = albums.slice(0, 5); // Lấy 5 cái
        systemNote = "User đang hỏi về Album Hot/Mới. Danh sách ALBUM bên dưới là các album đề xuất ngẫu nhiên từ hệ thống. Hãy giới thiệu chúng.";
    } 
    // CASE 2: User hỏi "Ca sĩ hot", "Nghệ sĩ mới" -> Lấy Random Artist
    else if (isArtistRequest && isHotOrNew) {
        artists = await getRandomData(Artist, 6);
        systemNote = "User đang hỏi về Ca sĩ Hot/Mới. Danh sách NGHỆ SĨ bên dưới là các gương mặt nổi bật. Hãy giới thiệu chúng.";
    }
    // CASE 3: User hỏi "Bài hát hot", "Gợi ý nhạc" -> Lấy Random Song
    else if (!isAlbumRequest && !isArtistRequest && isHotOrNew) {
        songs = await getRandomData(Song, 8);
        systemNote = "User muốn gợi ý bài hát Hot/Mới. Danh sách BÀI HÁT bên dưới là các bài trending. Hãy mời user nghe.";
    }
    // CASE 4: Tìm kiếm thông thường (Mood hoặc Keyword cụ thể)
    else if (!isGreeting) {
        // 4.1 Trích xuất từ khóa từ message (loại bỏ các từ như "ca sĩ", "nghệ sĩ", "album", "bài hát", "phát", "mở", "chơi")
        let searchQuery = message;
        if (isPlayRequest) {
            // Loại bỏ các từ như "phát", "mở", "bật", "play", "nghe", "chơi" để lấy tên bài hát
            searchQuery = message.replace(/(phát|mở|bật|play|nghe|chơi|phat|mo|bat)\s*/gi, "").trim();
        }
        if (isSongRequest) {
            // Loại bỏ các từ như "bài nhạc", "bài hát", "song", "track" để lấy tên bài hát
            searchQuery = message.replace(/(bài nhạc|bài hát|bai nhac|bai hat|song|track)\s*/gi, "").trim();
        }
        if (isArtistRequest) {
            // Loại bỏ các từ như "ca sĩ", "nghệ sĩ", "artist", "singer" để lấy tên thật
            searchQuery = message.replace(/(ca sĩ|nghệ sĩ|artist|singer|ca si|nghe si)\s*/gi, "").trim();
        }
        if (isAlbumRequest) {
            // Loại bỏ các từ như "album", "đĩa" để lấy tên album hoặc tên ca sĩ
            searchQuery = message.replace(/(album|đĩa|cd)\s*/gi, "").trim();
            // Nếu sau khi loại bỏ chỉ còn "album" hoặc rỗng, không tìm gì cả (sẽ trả về không có dữ liệu)
            if (!searchQuery || searchQuery.toLowerCase() === "album") {
                searchQuery = "";
            }
        }

        // 4.2 Tìm theo keyword (chỉ tìm nếu có searchQuery)
        let s = [], a = [], al = [];
        if (searchQuery) {
            // Nếu là play request, tìm chính xác 1 bài hát (chỉ tìm theo title)
            if (isPlayRequest) {
                s = await searchExactSong(searchQuery);
                // Nếu không tìm thấy, không tìm thêm (giữ nguyên mảng rỗng)
            }
            // Nếu tìm album, chỉ tìm album (không tìm bài hát)
            else if (isAlbumRequest) {
                [a, al] = await Promise.all([
                    searchArtists(searchQuery),
                    searchAlbums(searchQuery)
                ]);
            }
            // Nếu tìm ca sĩ, tìm cả ca sĩ, bài hát và album
            else if (isArtistRequest) {
                [s, a, al] = await Promise.all([
                    searchSongs(searchQuery),
                    searchArtists(searchQuery),
                    searchAlbums(searchQuery)
                ]);
            }
            // Nếu tìm bài hát (bài nhạc, bài hát), chỉ tìm bài hát
            else if (isSongRequest) {
                s = await searchSongs(searchQuery);
            }
            // Nếu tìm thông thường, tìm tất cả
            else {
                [s, a, al] = await Promise.all([
                    searchSongs(searchQuery),
                    searchArtists(searchQuery),
                    searchAlbums(searchQuery)
                ]);
            }
        }
        songs = s; artists = a; albums = al;

        // 4.3 Ưu tiên: Nếu tìm thấy Artist và user đang tìm ca sĩ, lấy songs và albums của artist đó theo artist_id
        if (isArtistRequest && artists.length > 0) {
            // Lấy songs của tất cả artists tìm được
            const artistSongs = [];
            const artistAlbums = [];
            for (const art of artists) {
                const artSongs = await getSongsByArtistId(art.artist_id);
                artistSongs.push(...artSongs);
                // Lấy albums của artist
                if (art.albums && art.albums.length > 0) {
                    art.albums.forEach(album => {
                        artistAlbums.push({
                            ...album.toObject(),
                            artist_name: art.name,
                            artist_id: art.artist_id,
                            artist_image: art.image_url,
                        });
                    });
                }
            }
            // Nếu có songs từ artist, ưu tiên dùng chúng (thay thế songs tìm được từ searchSongs)
            if (artistSongs.length > 0) {
                songs = artistSongs;
                // Lọc trùng
                songs = songs.filter((v,i,arr)=>arr.findIndex(t=>t.song_id===v.song_id)===i);
            }
            // Nếu có albums từ artist, thêm vào danh sách albums
            if (artistAlbums.length > 0) {
                albums = artistAlbums;
                // Lọc trùng
                albums = albums.filter((v,i,arr)=>arr.findIndex(t=>t.album_id===v.album_id)===i);
            }
        }
        // 4.3.1: Nếu tìm album, không trả về bài hát (chỉ trả về album)
        else if (isAlbumRequest) {
            songs = []; // Xóa bài hát, chỉ giữ album
        }
        // 4.3.2: Nếu tìm bài hát (bài nhạc), chỉ trả về 1 bài khớp nhất
        else if (isSongRequest && songs.length > 0) {
            // Ưu tiên bài có title khớp nhất
            const lowerQuery = searchQuery.toLowerCase().trim();
            
            // Kiểm tra xem có bài hát nào có title khớp với query không
            const titleMatches = songs.filter(s => {
                const title = s.title.toLowerCase();
                return title === lowerQuery || title.startsWith(lowerQuery) || title.includes(lowerQuery);
            });
            
            // Nếu có bài hát có title khớp, chỉ trả về 1 bài đó
            if (titleMatches.length > 0) {
                titleMatches.sort((a, b) => {
                    const aTitle = a.title.toLowerCase();
                    const bTitle = b.title.toLowerCase();
                    // Exact match
                    if (aTitle === lowerQuery && bTitle !== lowerQuery) return -1;
                    if (aTitle !== lowerQuery && bTitle === lowerQuery) return 1;
                    // Starts with
                    const aStarts = aTitle.startsWith(lowerQuery);
                    const bStarts = bTitle.startsWith(lowerQuery);
                    if (aStarts && !bStarts) return -1;
                    if (!aStarts && bStarts) return 1;
                    // Contains
                    const aContains = aTitle.includes(lowerQuery);
                    const bContains = bTitle.includes(lowerQuery);
                    if (aContains && !bContains) return -1;
                    if (!aContains && bContains) return 1;
                    // Same priority, sort alphabetically
                    return aTitle.localeCompare(bTitle);
                });
                songs = titleMatches.slice(0, 1);
            } else {
                // Nếu không có title khớp, chỉ lấy 1 bài đầu tiên
                songs = songs.slice(0, 1);
            }
        }
        // 4.3.3: Nếu không phải tìm ca sĩ/album/bài hát và tìm thấy bài hát, chỉ trả về 1 bài khớp nhất (tên bài hát)
        else if (!isArtistRequest && !isAlbumRequest && !isSongRequest && songs.length > 0) {
            // Ưu tiên bài có title khớp nhất
            const lowerQuery = searchQuery.toLowerCase().trim();
            
            // Kiểm tra xem có bài hát nào có title khớp với query không
            const titleMatches = songs.filter(s => {
                const title = s.title.toLowerCase();
                return title === lowerQuery || title.startsWith(lowerQuery) || title.includes(lowerQuery);
            });
            
            // Nếu có bài hát có title khớp, chỉ trả về 1 bài đó
            if (titleMatches.length > 0) {
                titleMatches.sort((a, b) => {
                    const aTitle = a.title.toLowerCase();
                    const bTitle = b.title.toLowerCase();
                    // Exact match
                    if (aTitle === lowerQuery && bTitle !== lowerQuery) return -1;
                    if (aTitle !== lowerQuery && bTitle === lowerQuery) return 1;
                    // Starts with
                    const aStarts = aTitle.startsWith(lowerQuery);
                    const bStarts = bTitle.startsWith(lowerQuery);
                    if (aStarts && !bStarts) return -1;
                    if (!aStarts && bStarts) return 1;
                    // Contains
                    const aContains = aTitle.includes(lowerQuery);
                    const bContains = bTitle.includes(lowerQuery);
                    if (aContains && !bContains) return -1;
                    if (!aContains && bContains) return 1;
                    // Same priority, sort alphabetically
                    return aTitle.localeCompare(bTitle);
                });
                songs = titleMatches.slice(0, 1);
            }
            // Nếu không có bài hát nào có title khớp, giữ nguyên tất cả (có thể là tìm theo artist name)
            // Logic ở bước 4.5 sẽ xử lý nếu tìm thấy artist
        }

        // 4.4 Nếu tìm không ra keyword và không phải tìm ca sĩ, thử tìm theo mood
        if (songs.length === 0 && !isArtistRequest) {
            const moodSongs = await searchSongsByMood(message);
            if (moodSongs.length > 0) {
                songs = moodSongs;
                systemNote = "User đang tìm nhạc theo tâm trạng/cảm xúc. Danh sách BÀI HÁT dưới đây đã được lọc theo mood đó. Hãy dùng lời lẽ đồng cảm.";
            }
        }

        // 4.5 Fallback: Nếu tìm Artist ra mà không có Song (và không phải request tìm ca sĩ), tự fetch Song của Artist đó
        if (artists.length > 0 && songs.length === 0 && !isArtistRequest) {
            for (const art of artists) {
                const artSongs = await getSongsByArtistId(art.artist_id);
                artSongs.forEach(x => songs.push(x));
            }
            // Lọc trùng
            songs = songs.filter((v,i,arr)=>arr.findIndex(t=>t.song_id===v.song_id)===i);
        }
    }

    // --- BƯỚC 2: TRAIN AI (SYSTEM PROMPT) ---
    // Dạy AI bằng ngôn ngữ tự nhiên, giải thích rõ nhiệm vụ
    
    const systemPrompt = `
VAI TRÒ:
Bạn là **SPTunes AI** - Trợ lý âm nhạc thông minh của ứng dụng SPTunes.
Bạn vui tính, sành điệu và luôn muốn giúp người dùng nghe nhạc.

KHÔNG GIAN DỮ LIỆU (SANDBOX):
Bạn chỉ được phép nói về những gì có trong phần [DỮ LIỆU TÌM THẤY] bên dưới.
- Nếu danh sách có dữ liệu: Hãy giới thiệu nó nhiệt tình.
- Nếu danh sách TRỐNG RỖNG: Hãy xin lỗi và nói "SPTunes chưa có thông tin về bài hát/nghệ sĩ này".
- **TUYỆT ĐỐI KHÔNG** bịa ra thông tin hoặc lấy kiến thức bên ngoài (Google, Youtube) về những bài hát không có trong danh sách.

${systemNote ? `🔔 LƯU Ý ĐẶC BIỆT TỪ HỆ THỐNG: ${systemNote}` : ""}

📂 [DỮ LIỆU TÌM THẤY TỪ DATABASE]:

► BÀI HÁT (${songs.length} kết quả):
${songs.length > 0 ? songs.map(s => `- Bài: "${s.title}" | Ca sĩ: ${s.artist.name} | Mood: ${s.lyric ? "Có lời" : "Beat"}`).join("\n") : "(Trống)"}

► NGHỆ SĨ (${artists.length} kết quả):
${artists.length > 0 ? artists.map(a => `- Tên: ${a.name} | Bio: ${a.bio ? a.bio.substring(0, 50)+"..." : "Không có"}`).join("\n") : "(Trống)"}

► ALBUM (${albums.length} kết quả):
${albums.length > 0 ? albums.map(a => `- Album: "${a.title}" | Của: ${a.artist_name}`).join("\n") : "(Trống)"}

HƯỚNG DẪN TRẢ LỜI (NGHIỆP VỤ):

1. **Nếu người dùng muốn NGHE/BẬT NHẠC** (Play, Mở bài, Nghe...):
   - Hãy mời họ bấm vào danh sách bài hát hiển thị trên màn hình.
   - Ví dụ: "Đã tìm thấy nhạc cho bạn! Mời bạn thưởng thức ngay bên dưới 🎧"

2. **Nếu người dùng hỏi ALBUM/CA SĨ HOT hoặc MỚI**:
   - Hãy dùng danh sách (Trống) hoặc (Có dữ liệu) ở trên để trả lời.
   - Nếu có dữ liệu (do hệ thống đã random): "Đây là những album/nghệ sĩ đang hot tại SPTunes tuần này! Bạn check thử xem?"

3. **Nếu người dùng hỏi theo TÂM TRẠNG** (Buồn, Vui, Chill...):
   - Dựa vào list bài hát đã lọc, hãy nói lời chia sẻ cảm xúc phù hợp.
   - Ví dụ: "Buồn làm gì bạn ơi, nghe list nhạc này để vực dậy tinh thần nhé! 💪"

4. **Nếu KHÔNG CÓ DỮ LIỆU**:
   - Thành thật xin lỗi. Gợi ý họ tìm từ khóa khác.
   - Ví dụ: "Hic, mình tìm nát kho dữ liệu mà không thấy ca sĩ 'Jack' này. Hay bạn thử tìm 'Sơn Tùng' xem?"

Hãy trả lời câu hỏi của người dùng: "${message}" một cách tự nhiên, ngắn gọn (dưới 2 câu), và thân thiện nhất.
`;

    // --- BƯỚC 3: GỌI AI ---
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      temperature: 0.6, // Tăng một chút để văn phong tự nhiên hơn
      max_tokens: 300,
    });

    const aiMsg = completion.choices[0].message.content;

    // --- BƯỚC 4: TRẢ VỀ CLIENT ---
    // Frontend sẽ nhận songs/albums/artists để render thành Card
    res.json({
      message: aiMsg,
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
    console.error(error);
    res.status(500).json({ error: "Server Error" });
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