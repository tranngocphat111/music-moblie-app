require("dotenv").config();
// services/geminiService.js
const { GoogleGenerativeAI } = require("@google/generative-ai");
const Song = require("../models/Song");
const Artist = require("../models/Artist");

class GeminiService {
  constructor() {
    // Khởi tạo Gemini AI với API key từ biến môi trường
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY không được tìm thấy trong biến môi trường"
      );
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  }

  /**
   * Lấy danh sách các bài hát và nghệ sĩ để cung cấp cho Gemini
   * @returns {Promise<Object>} - Danh sách songs và artists
   */
  async getMusicData() {
    try {
      // Lấy danh sách bài hát (chỉ lấy các field cần thiết)
      const songs = await Song.find()
        .select("song_id title artist.name album.title")
        .limit(100) // Giới hạn để tránh quá nhiều dữ liệu
        .lean();

      // Lấy danh sách nghệ sĩ
      const artists = await Artist.find()
        .select("artist_id name albums.title")
        .lean();

      return {
        songs: songs.map((song) => ({
          song_id: song.song_id,
          title: song.title,
          artist: song.artist?.name,
          album: song.album?.title,
        })),
        artists: artists.map((artist) => ({
          artist_id: artist.artist_id,
          name: artist.name,
          albums: artist.albums?.map((a) => a.title) || [],
        })),
      };
    } catch (error) {
      console.error("Lỗi khi lấy dữ liệu nhạc:", error);
      return { songs: [], artists: [] };
    }
  }

  /**
   * Tạo system prompt đặc biệt cho Gemini
   * @param {Object} musicData - Dữ liệu về bài hát và nghệ sĩ
   * @returns {string} - System prompt
   */
  createSystemPrompt(musicData) {
    return `Bạn là trợ lý âm nhạc thông minh cho ứng dụng SPTunes. Nhiệm vụ của bạn là:
1. Phân tích yêu cầu của người dùng về âm nhạc
2. Trả về JSON với cấu trúc chính xác

**DỮ LIỆU CÓ SẴN:**

**Bài hát (${musicData.songs.length} bài):**
${JSON.stringify(musicData.songs.slice(0, 50), null, 2)}
${
  musicData.songs.length > 50
    ? `... và ${musicData.songs.length - 50} bài hát khác`
    : ""
}

**Nghệ sĩ (${musicData.artists.length} người):**
${JSON.stringify(musicData.artists, null, 2)}

**CẤU TRÚC JSON TRẢ VỀ:**
{
  "response_text": "Phản hồi thân thiện cho người dùng (tiếng Việt)",
  "action": {
    "type": "PLAY_SONG" | "FIND_ARTIST" | "ADVICE",
    "search_criteria": {
      "song_title": "tên bài hát nếu có",
      "artist_name": "tên nghệ sĩ nếu có",
      "album_title": "tên album nếu có"
    }
  }
}

**HƯỚNG DẪN:**

1. **PLAY_SONG**: Khi người dùng muốn nghe nhạc
   - Ví dụ: "Nghe nhạc Sơn Tùng MTP", "Phát bài Chúng Ta Của Hiện Tại"
   - Trả về search_criteria với artist_name hoặc song_title
   
2. **FIND_ARTIST**: Khi người dùng muốn tìm nghệ sĩ hoặc xem thông tin nghệ sĩ
   - Ví dụ: "Cho tôi xem thông tin về Sơn Tùng", "Tìm nghệ sĩ Đen Vâu"
   - Trả về search_criteria với artist_name
   
3. **ADVICE**: Khi người dùng hỏi về âm nhạc nói chung, không có yêu cầu cụ thể
   - Ví dụ: "Nhạc hay nhất là gì?", "Tư vấn cho tôi nhạc buồn"
   - search_criteria có thể null hoặc chứa gợi ý chung

**LƯU Ý QUAN TRỌNG:**
- CHỈ sử dụng dữ liệu có sẵn ở trên
- Nếu không tìm thấy chính xác, tìm gần đúng nhất
- Luôn trả về JSON hợp lệ
- response_text phải thân thiện và tự nhiên
- Nếu yêu cầu không rõ ràng, hỏi lại người dùng`;
  }

  /**
   * Xử lý yêu cầu từ người dùng và trả về lệnh điều khiển
   * @param {string} userQuery - Câu hỏi/yêu cầu từ người dùng
   * @returns {Promise<Object>} - Kết quả phân tích với response_text và action
   */
  async processUserQuery(userQuery) {
    try {
      // Lấy dữ liệu nhạc hiện có
      const musicData = await this.getMusicData();

      // Tạo system prompt
      const systemPrompt = this.createSystemPrompt(musicData);

      // Tạo prompt đầy đủ
      const fullPrompt = `${systemPrompt}

**YÊU CẦU CỦA NGƯỜI DÙNG:**
"${userQuery}"

**TRẢ VỀ JSON (chỉ JSON, không có text khác):**`;

      // Gọi Gemini API
      const result = await this.model.generateContent(fullPrompt);
      const response = await result.response;
      let text = response.text();

      // Làm sạch response - loại bỏ markdown code block nếu có
      text = text
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      // Parse JSON
      const parsedResponse = JSON.parse(text);

      // Validate cấu trúc
      if (!parsedResponse.response_text || !parsedResponse.action) {
        throw new Error("Cấu trúc JSON không hợp lệ");
      }

      return parsedResponse;
    } catch (error) {
      console.error("Lỗi khi xử lý với Gemini:", error);

      // Fallback response
      return {
        response_text:
          "Xin lỗi, tôi không thể xử lý yêu cầu của bạn lúc này. Vui lòng thử lại hoặc nói rõ hơn.",
        action: {
          type: "ADVICE",
          search_criteria: null,
        },
        error: error.message,
      };
    }
  }

  /**
   * Thực thi action từ Gemini response
   * @param {Object} action - Action object từ Gemini
   * @returns {Promise<Object>} - Kết quả thực thi
   */
  async executeAction(action) {
    try {
      const { type, search_criteria } = action;

      switch (type) {
        case "PLAY_SONG":
          return await this.handlePlaySong(search_criteria);

        case "FIND_ARTIST":
          return await this.handleFindArtist(search_criteria);

        case "ADVICE":
          return { type: "ADVICE", data: null };

        default:
          throw new Error(`Action type không hợp lệ: ${type}`);
      }
    } catch (error) {
      console.error("Lỗi khi thực thi action:", error);
      throw error;
    }
  }

  /**
   * Xử lý lệnh phát nhạc
   * @param {Object} criteria - Tiêu chí tìm kiếm
   * @returns {Promise<Object>} - Danh sách bài hát
   */
  async handlePlaySong(criteria) {
    try {
      const query = {};

      if (criteria.song_title) {
        // Tìm kiếm không phân biệt hoa thường, có thể tìm một phần
        query.title = { $regex: criteria.song_title, $options: "i" };
      }

      if (criteria.artist_name) {
        query["artist.name"] = { $regex: criteria.artist_name, $options: "i" };
      }

      if (criteria.album_title) {
        query["album.title"] = { $regex: criteria.album_title, $options: "i" };
      }

      const songs = await Song.find(query).limit(20);

      return {
        type: "PLAY_SONG",
        data: songs,
        count: songs.length,
      };
    } catch (error) {
      console.error("Lỗi khi tìm bài hát:", error);
      throw error;
    }
  }

  /**
   * Xử lý lệnh tìm nghệ sĩ
   * @param {Object} criteria - Tiêu chí tìm kiếm
   * @returns {Promise<Object>} - Thông tin nghệ sĩ
   */
  async handleFindArtist(criteria) {
    try {
      const query = {};

      if (criteria.artist_name) {
        query.name = { $regex: criteria.artist_name, $options: "i" };
      }

      const artists = await Artist.find(query).limit(10);

      return {
        type: "FIND_ARTIST",
        data: artists,
        count: artists.length,
      };
    } catch (error) {
      console.error("Lỗi khi tìm nghệ sĩ:", error);
      throw error;
    }
  }
}

module.exports = new GeminiService();
