import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/constants/Api";
import apiClient, { makeAuthenticatedRequest } from "./apiClient";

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
  otp?: string; // Only in development
}

interface VerifyOTPResponse {
  message: string;
  resetToken: string;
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
    setTimeout(
      () => reject(new Error("Timeout: Connection taking too long")),
      duration
    )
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
      throw new Error(errorData.message || `Invalid ${context} data`);
    case 401:
      throw new Error("Unauthorized. Please log in again");
    case 403:
      throw new Error("Session expired. Please log in again");
    case 404:
      throw new Error(errorData.message || "Data not found");
    case 409:
      throw new Error("Email already in use");
    case 422:
      throw new Error("Invalid data format");
    case 429:
      throw new Error("Too many attempts. Please try again later");
    case 500:
    case 502:
    case 503:
      throw new Error("Server error. Please try again later");
    default:
      throw new Error(errorData.message || `${context} failed`);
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
      handleApiError(response, errorData, "Sign-in");
    }

    const data = await response.json();

    if (!data.token || !data.user) {
      throw new Error("Invalid server response");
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
      throw new Error("Cannot connect to server. Check network connection");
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
      handleApiError(response, errorData, "Sign-up");
    }

    const data = await response.json();

    if (!data.token || !data.user) {
      throw new Error("Invalid server response");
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
      throw new Error("Cannot connect to server. Check network connection");
    }
    throw error;
  }
};

/**
 * Fetch User Profile (with token)
 */
export const fetchUserProfile = async (token: string): Promise<User> => {
  try {
    return await makeAuthenticatedRequest<User>({
      method: "GET",
      url: "/users/me",
    });
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Cannot connect to server. Check network connection");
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
    const updatedUser = await makeAuthenticatedRequest<User>({
      method: "PUT",
      url: "/users/profile",
      data,
    });

    // Update local storage
    await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(updatedUser));

    return updatedUser;
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Cannot connect to server. Check network connection");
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
    return await makeAuthenticatedRequest<{ message: string }>({
      method: "PUT",
      url: "/users/change-password",
      data,
    });
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Cannot connect to server. Check network connection");
    }
    throw error;
  }
};

/**
 * Forgot Password - Send OTP to email
 */
export const forgotPassword = async (
  email: string
): Promise<ForgotPasswordResponse> => {
  const startTime = Date.now();
  console.log("\n🌐 [AUTH-SERVICE] forgotPassword called");
  console.log(`📧 [AUTH-SERVICE] Email: ${email}`);
  console.log(`🔗 [AUTH-SERVICE] API URL: ${API_URL}/users/forgot-password`);

  try {
    console.log(`📤 [AUTH-SERVICE] Sending POST request...`);
    const fetchPromise = fetch(`${API_URL}/users/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    console.log(
      `⏳ [AUTH-SERVICE] Waiting for response (timeout: 60s - includes cold start)...`
    );
    // Use longer timeout (60s) for Render.com cold start + email service
    const response = (await Promise.race([
      fetchPromise,
      createTimeoutPromise(60000), // ⚠️ Tăng lên 60s cho cold start
    ])) as Response;

    const responseTime = Date.now() - startTime;
    console.log(`📥 [AUTH-SERVICE] Response received (${responseTime}ms)`);
    console.log(
      `📊 [AUTH-SERVICE] Status: ${response.status} ${response.statusText}`
    );
    console.log(`📋 [AUTH-SERVICE] Headers:`, {
      contentType: response.headers.get("content-type"),
      contentLength: response.headers.get("content-length"),
    });

    if (!response.ok) {
      console.log(`❌ [AUTH-SERVICE] Response not OK: ${response.status}`);
      const errorData = await response.json().catch(() => ({}));
      console.log(`❌ [AUTH-SERVICE] Error data:`, errorData);
      handleApiError(response, errorData, "Send OTP");
    }

    const data = await response.json();
    const totalTime = Date.now() - startTime;
    console.log(`✅ [AUTH-SERVICE] Success (total: ${totalTime}ms)`);
    console.log(`📦 [AUTH-SERVICE] Response data:`, data);

    return data;
  } catch (error: any) {
    const errorTime = Date.now() - startTime;
    console.error(`❌ [AUTH-SERVICE] Error (${errorTime}ms)`);
    console.error(`❌ [AUTH-SERVICE] Error type: ${error.constructor.name}`);
    console.error(`❌ [AUTH-SERVICE] Error message: ${error.message}`);

    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Cannot connect to server. Check network connection");
    }
    throw error;
  }
};

/**
 * Verify OTP
 */
export const verifyOTP = async (
  email: string,
  otp: string
): Promise<VerifyOTPResponse> => {
  try {
    const fetchPromise = fetch(`${API_URL}/users/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });

    const response = (await Promise.race([
      fetchPromise,
      createTimeoutPromise(TIMEOUT_DURATION),
    ])) as Response;

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      handleApiError(response, errorData, "Verify OTP");
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Cannot connect to server. Check network connection");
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
      handleApiError(response, errorData, "Reset password");
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Cannot connect to server. Check network connection");
    }
    throw error;
  }
};

/**
 * Refresh Access Token
 * Automatically called by apiClient interceptor when token expires
 * Can also be called manually if needed
 *
 * @returns {Promise<string>} New access token
 * @throws {Error} If refresh token is missing or invalid
 */
export const refreshAccessToken = async (): Promise<string> => {
  try {
    const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);

    if (!refreshToken) {
      throw new Error("No refresh token available");
    }

    console.log("🔄 [AUTH-SERVICE] Refreshing access token...");

    const response = await fetch(`${API_URL}/users/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      console.log("❌ [AUTH-SERVICE] Refresh failed, clearing tokens");
      // If refresh fails, clear all tokens
      await AsyncStorage.multiRemove([
        TOKEN_KEY,
        REFRESH_TOKEN_KEY,
        USER_DATA_KEY,
      ]);
      throw new Error("Session expired. Please login again");
    }

    const data = await response.json();
    console.log("✅ [AUTH-SERVICE] Token refreshed successfully");

    // Save new token
    await AsyncStorage.setItem(TOKEN_KEY, data.token);

    return data.token;
  } catch (error) {
    console.error("❌ [AUTH-SERVICE] Refresh error:", error);
    throw error;
  }
};

/**
 * Logout from all devices
 * Clears all refresh tokens on the server
 */
export const logoutAllDevices = async (token: string): Promise<void> => {
  try {
    await makeAuthenticatedRequest({
      method: "POST",
      url: "/users/logout-all",
    });

    // Clear local storage
    await AsyncStorage.multiRemove([
      TOKEN_KEY,
      REFRESH_TOKEN_KEY,
      USER_DATA_KEY,
    ]);
  } catch (error) {
    console.error("Error logging out from all devices:", error);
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
