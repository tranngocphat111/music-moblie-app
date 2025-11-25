/**
 * API Client with Automatic Token Refresh
 *
 * Axios instance with interceptors that automatically:
 * - Adds authentication token to requests
 * - Refreshes expired tokens
 * - Retries failed requests after token refresh
 */

import axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "@/constants/Api";
import { router } from "expo-router";

// Constants
const TOKEN_KEY = "userToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const USER_DATA_KEY = "userData";

// Create axios instance
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Flag to prevent multiple refresh attempts
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

/**
 * Request Interceptor
 * Adds authentication token to all requests
 */
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await AsyncStorage.getItem(TOKEN_KEY);

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor
 * Handles token refresh on 401 errors
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & {
      _retry?: boolean;
    };

    // Check if error is 401 and has requiresRefresh flag
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      (error.response.data as any)?.code === "TOKEN_EXPIRED"
    ) {
      console.log(
        "🚨 apiClient: 401 error detected with TOKEN_EXPIRED. Attempting refresh."
      );
      if (isRefreshing) {
        // Queue this request while refresh is in progress
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);

        if (!refreshToken) {
          throw new Error("No refresh token available");
        }

        // Call refresh token endpoint
        const response = await axios.post(
          `${API_URL}/users/refresh-token`,
          { refreshToken },
          {
            headers: { "Content-Type": "application/json" },
          }
        );

        const { token: newAccessToken } = response.data;

        // Save new access token
        await AsyncStorage.setItem(TOKEN_KEY, newAccessToken);

        // Update authorization header
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        // Process queued requests
        processQueue(null, newAccessToken);

        // Retry original request
        return apiClient(originalRequest);
      } catch (refreshError) {
        console.error("❌ Token refresh failed:", refreshError);

        // Clear all tokens and redirect to login
        await AsyncStorage.multiRemove([
          TOKEN_KEY,
          REFRESH_TOKEN_KEY,
          USER_DATA_KEY,
        ]);

        processQueue(refreshError, null);

        // Redirect to login screen
        console.log(
          "❌ apiClient: Redirecting to sign-in due to token refresh failure."
        );

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Handle other errors
    if (error.response?.status === 403) {
      const data = error.response.data as any;
      if (data?.code === "INVALID_TOKEN") {
        // Invalid token - clear storage and redirect
        await AsyncStorage.multiRemove([
          TOKEN_KEY,
          REFRESH_TOKEN_KEY,
          USER_DATA_KEY,
        ]);
        router.replace("/(auth)/sign-in");
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Helper function to make authenticated requests
 */
export const makeAuthenticatedRequest = async <T = any>(
  config: AxiosRequestConfig
): Promise<T> => {
  try {
    const response = await apiClient(config);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Helper function to check if user is authenticated
 */
export const isAuthenticated = async (): Promise<boolean> => {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  return !!token;
};

/**
 * Helper function to get current token
 */
export const getToken = async (): Promise<string | null> => {
  return await AsyncStorage.getItem(TOKEN_KEY);
};

export default apiClient;
