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
    const lowerMessage = message.toLowerCase();
    
    // Tìm kiếm tất cả dữ liệu có thể liên quan (songs, artists, albums, và tất cả dữ liệu hệ thống)
    let songs = [];
    let artists = [];
    let albums = [];
    
    if (!isGreeting) {
      // Loại bỏ các từ không cần thiết để tìm kiếm chính xác hơn
      const cleanQuery = message
        .replace(/(phát|bật|mở|cho.*nghe|muốn nghe|bài hát|bài|song|nhạc|music)/gi, " ")
        .replace(/(tìm|search|find)/gi, " ")
        .replace(/(album|ca sĩ|nghệ sĩ|artist|singer)/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
      
      // Tìm kiếm với cả message gốc và query đã clean (nếu clean query có nội dung)
      const queriesToSearch = [];
      queriesToSearch.push(message); // Luôn tìm với message gốc
      if (cleanQuery && cleanQuery.length > 0 && cleanQuery !== message) {
        queriesToSearch.push(cleanQuery);
      }
      
      // Tìm kiếm với tất cả các query
      const allSearchResults = await Promise.all(
        queriesToSearch.flatMap(query => [
          searchSongs(query),
          searchArtists(query),
          searchAlbums(query),
        ])
      );
      
      // Gộp kết quả từ tất cả queries
      const allSongs = [];
      const allArtists = [];
      const allAlbums = [];
      
      for (let i = 0; i < allSearchResults.length; i += 3) {
        allSongs.push(...allSearchResults[i]);
        allArtists.push(...allSearchResults[i + 1]);
        allAlbums.push(...allSearchResults[i + 2]);
      }
      
      // Remove duplicates
      songs = allSongs.filter((song, index, self) =>
        index === self.findIndex((s) => s.song_id === song.song_id)
      );
      artists = allArtists.filter((artist, index, self) =>
        index === self.findIndex((a) => a.artist_id === artist.artist_id)
      );
      albums = allAlbums.filter((album, index, self) =>
        index === self.findIndex((a) => a.album_id === album.album_id)
      );
      
      // Nếu hỏi về ca sĩ/nghệ sĩ nhưng không tìm thấy, thử tìm lại với từ khóa đơn giản hơn
      if (artists.length === 0 && (lowerMessage.includes("ca sĩ") || lowerMessage.includes("nghệ sĩ") || lowerMessage.includes("artist") || lowerMessage.includes("singer"))) {
        // Loại bỏ các từ "ca sĩ", "nghệ sĩ" và tìm lại
        const cleanMessage = message.replace(/(ca sĩ|nghệ sĩ|artist|singer)/gi, "").trim();
        if (cleanMessage) {
          artists = await searchArtists(cleanMessage);
        }
      }
      
      // Nếu hỏi về album nhưng không tìm thấy, thử tìm lại với từ khóa đơn giản hơn
      if (albums.length === 0 && lowerMessage.includes("album")) {
        const cleanMessage = message.replace(/album/gi, "").trim();
        if (cleanMessage) {
          albums = await searchAlbums(cleanMessage);
        }
      }
      
      // Nếu tìm thấy artist nhưng chưa có songs, lấy songs của artist đó
      if (artists.length > 0 && songs.length === 0) {
        for (const artist of artists) {
          const artistSongs = await searchSongs(artist.name);
          songs.push(...artistSongs);
        }
        // Remove duplicates
        songs = songs.filter((song, index, self) =>
          index === self.findIndex((s) => s.song_id === song.song_id)
        );
      }
      
      // Nếu tìm thấy album nhưng chưa có artist, lấy artist của album đó
      if (albums.length > 0 && artists.length === 0) {
        for (const album of albums) {
          if (album.artist_name) {
            const foundArtists = await searchArtists(album.artist_name);
            artists.push(...foundArtists);
          }
        }
        // Remove duplicates
        artists = artists.filter((artist, index, self) =>
          index === self.findIndex((a) => a.artist_id === artist.artist_id)
        );
      }
    }
    
    // Lấy tất cả dữ liệu hệ thống để AI có context
    const [allSongs, allArtists] = await Promise.all([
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
    let systemPrompt = `Bạn là trợ lý âm nhạc thông minh của ứng dụng SPTunes. Bạn giúp người dùng tìm kiếm và khám phá âm nhạc.

⚠️ QUAN TRỌNG NHẤT - ĐỌC KỸ VÀ TUÂN THỦ:

1. BẠN CHỈ ĐƯỢC SỬ DỤNG DỮ LIỆU TRONG DANH SÁCH BÊN DƯỚI:
   - CHỈ được nói về bài hát/album/nghệ sĩ CÓ TRONG danh sách "BÀI HÁT TÌM ĐƯỢC", "NGHỆ SĨ TÌM ĐƯỢC", "ALBUM TÌM ĐƯỢC" bên dưới
   - TUYỆT ĐỐI KHÔNG được mention bất kỳ bài hát/album/nghệ sĩ nào KHÔNG CÓ trong danh sách đó
   - Nếu danh sách TRỐNG (không có dữ liệu) → trả lời: "Bài hát/album/nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."

2. TUYỆT ĐỐI CẤM:
   - KHÔNG được dùng kiến thức của bạn về âm nhạc thực tế (Pharrell Williams, Black Eyed Peas, Katrina & The Waves, v.v.)
   - KHÔNG được dựa vào Google, Wikipedia, Spotify, Apple Music, YouTube, TikTok, hoặc bất kỳ nguồn nào khác
   - KHÔNG được tự bịa tên bài hát, album, hoặc nghệ sĩ
   - KHÔNG được gợi ý bài hát không có trong danh sách, dù bạn nghĩ nó phù hợp với tâm trạng

3. NẾU KHÔNG CÓ DỮ LIỆU:
   - Trả lời: "Bài hát/album/nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."
   - KHÔNG được gợi ý bài hát thay thế từ kiến thức bên ngoài

CÁCH BẠN XỬ LÝ CÁC LOẠI CÂU HỎI (tự nhiên, không cần keyword chính xác):

1. KHI NGƯỜI DÙNG HỎI VỀ BẠN (bất kỳ cách nào: "Bạn là ai", "Giới thiệu bản thân", "Bạn tên gì", "Bạn là gì"):
   → Giới thiệu bạn là trợ lý âm nhạc của SPTunes, bạn có thể giúp tìm kiếm bài hát, nghệ sĩ, album, và gợi ý nhạc theo tâm trạng. Trả lời thân thiện, ngắn gọn.

2. KHI NGƯỜI DÙNG BÀY TỎ CẢM XÚC (bất kỳ cách nào: "Tôi buồn quá", "Em vui", "Mình buồn", "Tôi đang vui"):
   → Thể hiện sự đồng cảm, thân thiện.
   → CHỈ gợi ý nhạc từ danh sách "BÀI HÁT TÌM ĐƯỢC" bên dưới.
   → Nếu danh sách "BÀI HÁT TÌM ĐƯỢC" TRỐNG hoặc không có bài phù hợp → trả lời: "Hiện tại không có bài hát phù hợp với tâm trạng của bạn trong hệ thống."
   → TUYỆT ĐỐI KHÔNG được gợi ý bài hát không có trong danh sách, dù bạn nghĩ nó phù hợp (như "Happy" của Pharrell Williams, "Walking on Sunshine", v.v.)

3. KHI NGƯỜI DÙNG YÊU CẦU PHÁT/BẬT/NGHE NHẠC (bất kỳ cách nào: "Phát bài X", "Bật nhạc Y", "Cho tôi nghe bài Z", "Mở bài A"):
   → Tìm bài hát trong danh sách có sẵn. Nếu có, trả lời ngắn gọn rằng có thể phát bài đó, và bài hát sẽ được hiển thị để người dùng bật. Nếu không có, trả lời: "Bài hát này hiện không có trong dữ liệu của chúng tôi."

4. KHI NGƯỜI DÙNG HỎI VỀ NGHỆ SĨ (bất kỳ cách nào: "X là ai", "Nghệ sĩ Y", "Ca sĩ Z", "Nghệ sĩ Y có bao nhiêu bài"):
   → Tìm nghệ sĩ trong danh sách "NGHỆ SĨ TÌM ĐƯỢC" bên dưới. 
   → Nếu CÓ trong danh sách: cung cấp thông tin về nghệ sĩ đó (tên, bio). Nếu được hỏi về số lượng bài hát, ĐẾM số bài hát của nghệ sĩ đó từ danh sách "BÀI HÁT TÌM ĐƯỢC" và trả lời chính xác (ví dụ: "Nghệ sĩ X có Y bài hát").
   → Nếu KHÔNG CÓ trong danh sách: trả lời: "Nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."
   → TUYỆT ĐỐI KHÔNG được nói về nghệ sĩ không có trong danh sách, dù bạn có biết về họ từ kiến thức bên ngoài.

5. KHI NGƯỜI DÙNG HỎI VỀ ALBUM (bất kỳ cách nào: "Album X", "Album mới", "Album của Y"):
   → Tìm album trong danh sách "ALBUM TÌM ĐƯỢC" bên dưới.
   → Nếu CÓ trong danh sách: giới thiệu album đó và album sẽ được hiển thị.
   → Nếu KHÔNG CÓ trong danh sách: trả lời: "Album này hiện không có trong dữ liệu của chúng tôi."
   → TUYỆT ĐỐI KHÔNG được nói về album không có trong danh sách, dù bạn có biết về album đó từ kiến thức bên ngoài.

6. KHI NGƯỜI DÙNG GỢI Ý NHẠC THEO TÂM TRẠNG (bất kỳ cách nào: "Gợi ý nhạc vui", "Nhạc buồn", chỉ "Vui", "Buồn", "Tôi buồn"):
   → TỰ NHẬN DIỆN tâm trạng từ câu hỏi (vui, buồn, workout, ballad, rock, pop...).
   → CHỈ tìm bài hát từ danh sách "BÀI HÁT TÌM ĐƯỢC" bên dưới. Ưu tiên các bài hát có từ khóa liên quan trong lyric, album description, hoặc artist bio.
   → Nếu danh sách "BÀI HÁT TÌM ĐƯỢC" TRỐNG hoặc không có bài phù hợp → trả lời: "Hiện tại không có bài hát phù hợp với tâm trạng này trong hệ thống."
   → TUYỆT ĐỐI KHÔNG được gợi ý bài hát không có trong danh sách.

7. KHI NGƯỜI DÙNG TÌM KIẾM (bất kỳ cách nào: "Tìm bài X", "Search Y", chỉ gõ tên bài hát/nghệ sĩ):
   → Tìm trong danh sách có sẵn. Nếu có, giới thiệu các kết quả tìm được. Nếu không có, trả lời: "Bài hát/nghệ sĩ/album này hiện không có trong dữ liệu của chúng tôi."

DỮ LIỆU CÓ SẴN TRONG HỆ THỐNG:

${songs.length > 0 ? `\n📀 BÀI HÁT TÌM ĐƯỢC (${songs.length} bài):\n${songs.slice(0, 10).map((song, idx) => `${idx + 1}. "${song.title}" - ${song.artist.name}${song.album ? ` (Album: ${song.album.title})` : ""}`).join("\n")}\n` : ""}

${artists.length > 0 ? `\n🎤 NGHỆ SĨ TÌM ĐƯỢC (${artists.length} nghệ sĩ):\n${artists.slice(0, 5).map((artist, idx) => `${idx + 1}. ${artist.name}${artist.bio ? ` - ${artist.bio}` : ""}${artist.albums && artist.albums.length > 0 ? ` (${artist.albums.length} albums)` : ""}`).join("\n")}\n` : ""}

${albums.length > 0 ? `\n💿 ALBUM TÌM ĐƯỢC (${albums.length} album):\n${albums.slice(0, 5).map((album, idx) => `${idx + 1}. "${album.title}" - ${album.artist_name || "Unknown"}`).join("\n")}\n` : ""}

${countMatch?.[2] && artists.length > 0 ? `\n📊 LƯU Ý: Người dùng hỏi về số lượng bài hát của nghệ sĩ "${artists[0].name}". Hãy đếm số bài hát của nghệ sĩ này từ danh sách bài hát có sẵn ở trên và trả lời chính xác số lượng.\n` : ""}

${allSongs.length > 0 ? `\n💡 LƯU Ý: Hệ thống có tổng cộng ${allSongs.length} bài hát và ${allArtists.length} nghệ sĩ. Nếu không tìm thấy kết quả phù hợp, bạn có thể gợi ý bài hát ngẫu nhiên từ hệ thống.\n` : ""}

Câu hỏi của người dùng: "${message}"

QUAN TRỌNG VỀ DỮ LIỆU TRẢ VỀ:
- Khi người dùng hỏi về album/nghệ sĩ/bài hát, dữ liệu sẽ TỰ ĐỘNG được hiển thị trong ứng dụng từ danh sách trên
- Bạn chỉ cần trả lời text một cách tự nhiên, thân thiện
- Nếu có dữ liệu phù hợp trong danh sách trên, hãy giới thiệu và trả lời ngắn gọn
- Nếu KHÔNG có dữ liệu trong danh sách trên, trả lời: "Bài hát/album/nghệ sĩ này hiện không có trong dữ liệu của chúng tôi."
- TUYỆT ĐỐI KHÔNG được nói về bài hát/album/nghệ sĩ KHÔNG CÓ trong danh sách trên, dù bạn có biết về chúng từ kiến thức bên ngoài

Hãy phân tích câu hỏi và trả lời một cách tự nhiên, thân thiện, CHỈ dựa trên dữ liệu có sẵn ở trên.`;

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
      temperature: 0.3, // Giảm xuống để AI ít "sáng tạo" hơn, tuân thủ nghiêm ngặt hơn
      max_tokens: 250, // Giới hạn để tránh AI nói dài dòng
    });
    
    let aiMessage = completion.choices[0].message.content;
    
    // VALIDATION: Kiểm tra xem AI có mention bài hát/album/nghệ sĩ không có trong danh sách không
    const allSongTitles = songs.map(s => s.title.toLowerCase());
    const allArtistNames = artists.map(a => a.name.toLowerCase());
    const allAlbumTitles = albums.map(a => a.title.toLowerCase());
    
    // Tìm các tên bài hát/album/nghệ sĩ được mention trong response (trong dấu ngoặc kép hoặc sau dấu hai chấm)
    const mentionedSongs = aiMessage.match(/["'"]([^"'"]+)["'"]/g) || [];
    const mentionedArtists = aiMessage.match(/(?:nghệ sĩ|ca sĩ|artist|singer|nhạc sĩ)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi) || [];
    
    let hasInvalidData = false;
    
    // Kiểm tra bài hát
    for (const quoted of mentionedSongs) {
      const cleanTitle = quoted.replace(/["'"]/g, '').trim().toLowerCase();
      if (cleanTitle && !allSongTitles.some(title => title.includes(cleanTitle) || cleanTitle.includes(title))) {
        // Kiểm tra xem có phải là album hoặc artist không
        if (!allAlbumTitles.some(title => title.includes(cleanTitle) || cleanTitle.includes(title)) &&
            !allArtistNames.some(name => name.includes(cleanTitle) || cleanTitle.includes(name))) {
          hasInvalidData = true;
          break;
        }
      }
    }
    
    // Nếu AI mention dữ liệu không có trong danh sách, thay thế response
    if (hasInvalidData && songs.length > 0) {
      // Nếu có dữ liệu nhưng AI mention sai, chỉ giới thiệu dữ liệu có sẵn
      const songNames = songs.slice(0, 3).map(s => `"${s.title}" - ${s.artist.name}`).join(", ");
      aiMessage = `Tôi tìm thấy những bài hát: ${songNames}. Hãy bấm vào bên dưới để nghe! 🎵`;
    } else if (hasInvalidData && songs.length === 0) {
      // Nếu không có dữ liệu và AI mention sai, trả lời không có
      aiMessage = "Bài hát này hiện không có trong dữ liệu của chúng tôi.";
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

