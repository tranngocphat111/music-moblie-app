import React, { createContext, useState, useContext, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { API_URL } from "@/constants/Api";

interface User {
  _id: string;
  user_id?: string;
  username: string;
  email: string;
  avatar_url?: string;
  token?: string; // Added for API authorization
}

interface AuthError {
  message: string;
  code?: string;
}

interface SignInData {
  email: string;
  password: string;
}

interface SignUpData {
  username: string;
  email: string;
  password: string;
}

interface SocialAuthData {
  provider: "google" | "facebook";
  providerId: string;
  email: string;
  name: string;
  photoURL?: string;
  accessToken: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: AuthError | null;
  signIn: (data: SignInData) => Promise<void>;
  signUp: (data: SignUpData) => Promise<void>;
  socialAuth: (data: SocialAuthData) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  updateUser: (user: User) => void;
  refreshAccessToken: () => Promise<string | null>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<AuthError | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (!token || !refreshToken) return;

    const refreshInterval = setInterval(() => {
      handleRefreshToken();
    }, 14 * 60 * 1000);

    return () => clearInterval(refreshInterval);
  }, [token, refreshToken]);

  const clearError = () => {
    setError(null);
  };

  useEffect(() => {
    console.log("📊 AuthContext: isAuthenticated changed to", !!user);
  }, [user]);

  const checkAuth = async () => {
    console.log("🔄 checkAuth: Starting authentication check.");
    try {
      const savedToken = await AsyncStorage.getItem("userToken");
      const savedRefreshToken = await AsyncStorage.getItem("refreshToken");
      const savedUser = await AsyncStorage.getItem("userData");

      if (savedToken && savedUser) {
        console.log("✅ checkAuth: Found saved token and user data.");
        setToken(savedToken);
        setRefreshToken(savedRefreshToken);
        const userData = JSON.parse(savedUser);
        setUser({ ...userData, token: savedToken });
        console.log("➡️ checkAuth: User and token restored.", {
          userEmail: userData.email,
          tokenExists: !!savedToken,
        });
      } else {
        console.log("ℹ️ checkAuth: No saved token or user data found.");
      }
    } catch (error) {
      console.error("❌ checkAuth: Error checking auth:", error);
    } finally {
      setIsLoading(false);
      console.log(
        "🏁 checkAuth: Finished authentication check. isLoading set to false."
      );
    }
  };

  const handleRefreshToken = async (): Promise<string | null> => {
    console.log("🔄 handleRefreshToken: Function called.");
    try {
      if (!refreshToken) {
        console.log("⚠️ No refresh token available");
        return null;
      }

      console.log("🔄 Refreshing access token...");

      const response = await fetch(`${API_URL}/users/refresh-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        console.log("❌ Refresh token failed, logging out");
        await logout();
        return null;
      }

      const data = await response.json();
      const newToken = data.token;

      console.log("✅ Token refreshed successfully");

      await AsyncStorage.setItem("userToken", newToken);
      setToken(newToken);

      // Update user object with new token
      if (user) {
        setUser({ ...user, token: newToken });
      }

      return newToken;
    } catch (error) {
      console.error("❌ handleRefreshToken: Error refreshing token:", error);
      await logout();
      return null;
    }
  };

  // Expose refresh function for use by other components
  const refreshAccessToken = async (): Promise<string | null> => {
    return handleRefreshToken();
  };

  const signIn = async ({ email, password }: SignInData) => {
    try {
      setIsLoading(true);
      setError(null);

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Timeout: Kết nối quá lâu")), 10000)
      );

      const fetchPromise = fetch(`${API_URL}/users/sign-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const response = (await Promise.race([
        fetchPromise,
        timeoutPromise,
      ])) as Response;

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        switch (response.status) {
          case 400:
          case 401:
            throw new Error("Incorrect email or password");
          case 404:
            throw new Error("Account does not exist");
          case 429:
            throw new Error("Too many attempts. Please try again later");
          case 500:
          case 502:
          case 503:
            throw new Error("Server error. Please try again later");
          default:
            throw new Error(errorData.message || "Sign-in failed");
        }
      }

      const data = await response.json();

      if (!data.token || !data.user) {
        throw new Error("Phản hồi từ server không hợp lệ");
      }

      await AsyncStorage.setItem("userToken", data.token);
      await AsyncStorage.setItem("userData", JSON.stringify(data.user));
      await AsyncStorage.setItem("userEmail", data.user.email); // Save email for history

      if (data.refreshToken) {
        console.log("💾 socialAuth: Saving refreshToken to AsyncStorage.");
        await AsyncStorage.setItem("refreshToken", data.refreshToken);
        setRefreshToken(data.refreshToken);
      }

      setToken(data.token);
      setUser({ ...data.user, token: data.token });
      console.log("✅ socialAuth: User and token set in AuthContext.", {
        user: data.user.email,
        tokenExists: !!data.token,
      });
    } catch (error: any) {
      console.error(
        "❌ socialAuth: Error during social authentication:",
        error
      );
      const authError: AuthError = {
        message: error.message || "Sign-in failed",
        code: error.code,
      };
      setError(authError);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async ({ username, email, password }: SignUpData) => {
    try {
      setIsLoading(true);
      setError(null);

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("Timeout: Connection taking too long")),
          10000
        )
      );

      const fetchPromise = fetch(`${API_URL}/users/sign-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      const response = (await Promise.race([
        fetchPromise,
        timeoutPromise,
      ])) as Response;

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        switch (response.status) {
          case 400:
            throw new Error(errorData.message || "Invalid sign-up data");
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
            throw new Error(errorData.message || "Sign-up failed");
        }
      }

      const data = await response.json();

      if (!data.token || !data.user) {
        throw new Error("Invalid server response");
      }

      await AsyncStorage.setItem("userToken", data.token);
      await AsyncStorage.setItem("userData", JSON.stringify(data.user));
      await AsyncStorage.setItem("userEmail", data.user.email); // Save email for history

      if (data.refreshToken) {
        await AsyncStorage.setItem("refreshToken", data.refreshToken);
        setRefreshToken(data.refreshToken);
      }

      setToken(data.token);
      setUser(data.user);
    } catch (error: any) {
      const authError: AuthError = {
        message: error.message || "Sign-up failed",
        code: error.code,
      };
      setError(authError);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    return signIn({ email, password });
  };

  const register = async (name: string, email: string, password: string) => {
    return signUp({ username: name, email, password });
  };

  const socialAuth = async ({
    provider,
    providerId,
    email,
    name,
    photoURL,
    accessToken,
  }: SocialAuthData) => {
    try {
      setIsLoading(true);
      setError(null);

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("Timeout: Connection taking too long")),
          10000
        )
      );

      const fetchPromise = fetch(`${API_URL}/users/social-auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          providerId,
          email,
          username: name,
          photoURL,
          accessToken,
        }),
      });

      const response = (await Promise.race([
        fetchPromise,
        timeoutPromise,
      ])) as Response;

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        switch (response.status) {
          case 400:
            throw new Error(errorData.message || "Invalid data");
          case 401:
            throw new Error("Authentication failed");
          case 429:
            throw new Error("Too many attempts. Please try again later");
          case 500:
          case 502:
          case 503:
            throw new Error("Server error. Please try again later");
          default:
            throw new Error(errorData.message || `${provider} Sign-in failed`);
        }
      }

      const data = await response.json();

      if (!data.token || !data.user) {
        throw new Error("Invalid server response");
      }

      await AsyncStorage.setItem("userToken", data.token);
      await AsyncStorage.setItem("userData", JSON.stringify(data.user));

      if (data.refreshToken) {
        await AsyncStorage.setItem("refreshToken", data.refreshToken);
        setRefreshToken(data.refreshToken);
      }

      setToken(data.token);
      setUser({ ...data.user, token: data.token });
    } catch (error: any) {
      const authError: AuthError = {
        message: error.message || "Authentication failed",
        code: error.code,
      };
      setError(authError);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    console.log("🚪 logout: Initiating logout process.");
    try {
      if (token && refreshToken) {
        try {
          console.log("📤 logout: Calling logout endpoint.");
          await fetch(`${API_URL}/users/logout`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ refreshToken }),
          });
          console.log("✅ logout: Logout endpoint called successfully.");
        } catch (err) {
          console.error("❌ logout: Error calling logout endpoint:", err);
        }
      }

      console.log("🗑️ logout: Clearing AsyncStorage items.");
      await AsyncStorage.removeItem("userToken");
      await AsyncStorage.removeItem("refreshToken");
      await AsyncStorage.removeItem("userData");

      console.log("🚫 logout: Clearing AuthContext state.");
      setToken(null);
      setRefreshToken(null);
      setUser(null);

      console.log("➡️ logout: Redirecting to sign-in page.");
      router.replace("/(auth)/sign-in");
    } catch (error) {
      console.error("❌ logout: Logout error:", error);
    }
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    AsyncStorage.setItem("userData", JSON.stringify(updatedUser));
  };

  const logoutAllDevices = async () => {
    try {
      if (token) {
        try {
          await fetch(`${API_URL}/users/logout-all`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          });
          console.log("✅ Logged out from all devices");
        } catch (err) {
          console.error("Error calling logout-all endpoint:", err);
        }
      }

      await AsyncStorage.removeItem("userToken");
      await AsyncStorage.removeItem("refreshToken");
      await AsyncStorage.removeItem("userData");

      setToken(null);
      setRefreshToken(null);
      setUser(null);

      router.replace("/(auth)/sign-in");
    } catch (error) {
      console.error("Logout all devices error:", error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token,
        error,
        signIn,
        signUp,
        socialAuth,
        login,
        register,
        logout,
        logoutAllDevices,
        updateUser,
        refreshAccessToken,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
