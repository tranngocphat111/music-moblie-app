import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/constants/Api";

export interface User {
  _id: string;
  user_id?: string;
  username: string;
  email: string;
  avatar_url?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  refreshToken?: string;
}

interface ForgotPasswordResponse {
  message: string;
  resetToken?: string; // Only in development
}

interface ResetPasswordResponse {
  message: string;
}

interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

interface UpdateProfileData {
  username?: string;
  avatar_url?: string;
}

// Constants
const TIMEOUT_DURATION = 10000;
const TOKEN_KEY = "userToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const USER_DATA_KEY = "userData";

/**
 * Helper function to create timeout promise
 */
const createTimeoutPromise = (duration: number) => {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error("Timeout: Kết nối quá lâu")), duration)
  );
};

/**
 * Helper function to handle API errors
 */
const handleApiError = (
  response: Response,
  errorData: any,
  context: string
) => {
  switch (response.status) {
    case 400:
      throw new Error(errorData.message || `Dữ liệu ${context} không hợp lệ`);
    case 401:
      throw new Error("Không có quyền truy cập. Vui lòng đăng nhập lại");
    case 403:
      throw new Error("Phiên làm việc hết hạn. Vui lòng đăng nhập lại");
    case 404:
      throw new Error(errorData.message || "Không tìm thấy dữ liệu");
    case 409:
      throw new Error("Email đã được sử dụng");
    case 422:
      throw new Error("Dữ liệu không đúng định dạng");
    case 429:
      throw new Error("Quá nhiều lần thử. Vui lòng thử lại sau");
    case 500:
    case 502:
    case 503:
      throw new Error("Lỗi server. Vui lòng thử lại sau");
    default:
      throw new Error(errorData.message || `${context} thất bại`);
  }
};

/**
 * Sign In
 */
export const signIn = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    const fetchPromise = fetch(`${API_URL}/users/sign-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const response = (await Promise.race([
      fetchPromise,
      createTimeoutPromise(TIMEOUT_DURATION),
    ])) as Response;

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Đăng nhập");
    }

    const data = await response.json();

    if (!data.token || !data.user) {
      throw new Error("Phản hồi từ server không hợp lệ");
    }

    // Save to storage
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(data.user));
    if (data.refreshToken) {
      await AsyncStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }
    throw error;
  }
};

/**
 * Sign Up
 */
export const signUp = async (
  username: string,
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    const fetchPromise = fetch(`${API_URL}/users/sign-up`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });

    const response = (await Promise.race([
      fetchPromise,
      createTimeoutPromise(TIMEOUT_DURATION),
    ])) as Response;

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Đăng ký");
    }

    const data = await response.json();

    if (!data.token || !data.user) {
      throw new Error("Phản hồi từ server không hợp lệ");
    }

    // Save to storage
    await AsyncStorage.setItem(TOKEN_KEY, data.token);
    await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(data.user));
    if (data.refreshToken) {
      await AsyncStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }
    throw error;
  }
};

/**
 * Fetch User Profile (with token)
 */
export const fetchUserProfile = async (token: string): Promise<User> => {
  try {
    const response = await fetch(`${API_URL}/users/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Lấy thông tin người dùng");
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }
    throw error;
  }
};

/**
 * Update User Profile
 */
export const updateProfile = async (
  token: string,
  data: UpdateProfileData
): Promise<User> => {
  try {
    const response = await fetch(`${API_URL}/users/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Cập nhật thông tin");
    }

    const updatedUser = await response.json();

    // Update local storage
    await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(updatedUser));

    return updatedUser;
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }
    throw error;
  }
};

/**
 * Change Password
 */
export const changePassword = async (
  token: string,
  data: ChangePasswordData
): Promise<{ message: string }> => {
  try {
    const response = await fetch(`${API_URL}/users/change-password`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Đổi mật khẩu");
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }
    throw error;
  }
};

/**
 * Forgot Password - Send reset link
 */
export const forgotPassword = async (
  email: string
): Promise<ForgotPasswordResponse> => {
  try {
    const fetchPromise = fetch(`${API_URL}/users/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    // Use longer timeout (30s) for email service
    const response = (await Promise.race([
      fetchPromise,
      createTimeoutPromise(30000),
    ])) as Response;

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Gửi email reset");
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }
    throw error;
  }
};

/**
 * Reset Password with token
 */
export const resetPassword = async (
  resetToken: string,
  newPassword: string
): Promise<ResetPasswordResponse> => {
  try {
    const fetchPromise = fetch(`${API_URL}/users/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: resetToken, newPassword }),
    });

    const response = (await Promise.race([
      fetchPromise,
      createTimeoutPromise(TIMEOUT_DURATION),
    ])) as Response;

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Đặt lại mật khẩu");
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }
    throw error;
  }
};

/**
 * Refresh Access Token
 */
export const refreshAccessToken = async (): Promise<string> => {
  try {
    const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);

    if (!refreshToken) {
      throw new Error("No refresh token available");
    }

    const response = await fetch(`${API_URL}/users/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      // If refresh fails, clear all tokens
      await AsyncStorage.multiRemove([
        TOKEN_KEY,
        REFRESH_TOKEN_KEY,
        USER_DATA_KEY,
      ]);
      throw new Error("Session expired. Please login again");
    }

    const data = await response.json();

    // Save new token
    await AsyncStorage.setItem(TOKEN_KEY, data.token);

    return data.token;
  } catch (error) {
    throw error;
  }
};

/**
 * Logout - Clear local storage
 */
export const logout = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove([
      TOKEN_KEY,
      REFRESH_TOKEN_KEY,
      USER_DATA_KEY,
    ]);
  } catch (error) {
    console.error("Error during logout:", error);
    throw error;
  }
};

/**
 * Get stored token
 */
export const getStoredToken = async (): Promise<string | null> => {
  return AsyncStorage.getItem(TOKEN_KEY);
};

/**
 * Get stored user data
 */
export const getStoredUser = async (): Promise<User | null> => {
  const userData = await AsyncStorage.getItem(USER_DATA_KEY);
  return userData ? JSON.parse(userData) : null;
};
