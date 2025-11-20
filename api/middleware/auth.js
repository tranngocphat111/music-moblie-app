const jwt = require("jsonwebtoken");

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Không có token, truy cập bị từ chối",
      code: "NO_TOKEN",
      requiresAuth: true,
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      // Differentiate between expired and invalid tokens
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({
          message: "Token đã hết hạn",
          code: "TOKEN_EXPIRED",
          requiresRefresh: true,
          expiredAt: err.expiredAt,
        });
      }

      if (err.name === "JsonWebTokenError") {
        return res.status(403).json({
          message: "Token không hợp lệ",
          code: "INVALID_TOKEN",
          requiresAuth: true,
        });
      }

      // Other JWT errors
      return res.status(403).json({
        message: "Xác thực thất bại",
        code: "AUTH_FAILED",
        error: err.message,
      });
    }

    req.user = user;
    next();
  });
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      req.user = null;
    } else {
      req.user = user;
    }
    next();
  });
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Yêu cầu đăng nhập",
        code: "REQUIRES_AUTH",
      });
    }

    const userRole = req.user.role || "user";

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        message: "Không có quyền truy cập",
        code: "INSUFFICIENT_PERMISSIONS",
        requiredRoles: roles,
        userRole: userRole,
      });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  optionalAuth,
  requireRole,
};

// Backward compatibility
module.exports.default = authenticateToken;
