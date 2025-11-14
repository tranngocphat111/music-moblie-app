// middleware/musicController.js
const geminiService = require("../services/geminiService");

/**
 * Middleware xử lý query ngôn ngữ tự nhiên và chuyển đổi thành action
 * Sử dụng Gemini để phân tích ý định người dùng
 */
const processMusicQuery = async (req, res, next) => {
  try {
    // Lấy query từ request (có thể từ query params hoặc body)
    const userQuery = req.query.q || req.body.query;

    if (!userQuery) {
      return res.status(400).json({
        success: false,
        message: "Thiếu tham số query (q hoặc query)",
      });
    }

    // Gửi query đến Gemini để xử lý
    const geminiResponse = await geminiService.processUserQuery(userQuery);

    // Thực thi action nếu cần
    let actionResult = null;
    if (geminiResponse.action.type !== "ADVICE") {
      actionResult = await geminiService.executeAction(geminiResponse.action);
    }

    // Trả về kết quả
    return res.json({
      success: true,
      response_text: geminiResponse.response_text,
      action: geminiResponse.action,
      data: actionResult?.data || null,
      count: actionResult?.count || 0,
    });
  } catch (error) {
    console.error("Lỗi trong musicController middleware:", error);
    return res.status(500).json({
      success: false,
      message: "Đã xảy ra lỗi khi xử lý yêu cầu",
      error: error.message,
    });
  }
};

/**
 * Middleware để validate và chuẩn bị dữ liệu cho Gemini
 */
const validateMusicQuery = (req, res, next) => {
  const userQuery = req.query.q || req.body.query;

  // Kiểm tra độ dài query
  if (userQuery && userQuery.length > 500) {
    return res.status(400).json({
      success: false,
      message: "Query quá dài. Vui lòng giới hạn trong 500 ký tự.",
    });
  }

  // Kiểm tra query có chứa ký tự đặc biệt nguy hiểm không
  const dangerousPattern = /<script|javascript:|onerror=/i;
  if (userQuery && dangerousPattern.test(userQuery)) {
    return res.status(400).json({
      success: false,
      message: "Query chứa nội dung không hợp lệ.",
    });
  }

  next();
};

module.exports = {
  processMusicQuery,
  validateMusicQuery,
};
