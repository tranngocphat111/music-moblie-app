import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Alert,
  Animated,
  Dimensions,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Text,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  forgotPassword,
  verifyOTP,
  resetPassword,
} from "@/services/authService";

// Import các component con
import ForgotPasswordHeader from "../../components/auth/ForgotPasswordHeader";
import EmailStep from "../../components/auth/EmailStep";
import OTPStep from "../../components/auth/OTPStep";
import ResetStep from "../../components/auth/ResetStep";

const { width, height } = Dimensions.get("window");

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();

  // 'email' | 'otp' | 'reset'
  const [step, setStep] = useState<"email" | "otp" | "reset">("email");
  const [email, setEmail] = useState<string>("");
  const [resetToken, setResetToken] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Check if there's a token in URL (from email link - old flow compatibility)
  useEffect(() => {
    console.log("🔍 [FORGOT-PASSWORD] Checking for token...");
    console.log("📦 [FORGOT-PASSWORD] Token param:", token);
    console.log("📦 [FORGOT-PASSWORD] Token type:", typeof token);

    if (token && typeof token === "string") {
      console.log("✅ [FORGOT-PASSWORD] Token found, setting up reset step");
      console.log(
        "🔑 [FORGOT-PASSWORD] Token value:",
        token.substring(0, 30) + "..."
      );
      setResetToken(token);
      setStep("reset");
    } else {
      console.log("ℹ️ [FORGOT-PASSWORD] No token found, staying on email step");
    }
  }, [token]);

  // Gửi OTP
  const handleSendOTP = async (emailInput: string) => {
    const startTime = Date.now();
    console.log("\n📧 [FRONTEND] Forgot Password - Starting request");
    console.log(`📝 [FRONTEND] Email input: ${emailInput}`);
    console.log(`⏰ [FRONTEND] Timestamp: ${new Date().toISOString()}`);

    try {
      setIsLoading(true);
      console.log(`🚀 [FRONTEND] Calling forgotPassword API...`);

      const response = await forgotPassword(emailInput);

      const responseTime = Date.now() - startTime;
      console.log(`✅ [FRONTEND] Response received (${responseTime}ms)`);
      console.log(
        "📦 [FRONTEND] Response data:",
        JSON.stringify(response, null, 2)
      );

      setEmail(emailInput);
      setStep("otp");

      Alert.alert(
        "Thành công",
        response.message || "Mã OTP đã được gửi đến email của bạn"
      );
    } catch (error: any) {
      const errorTime = Date.now() - startTime;
      console.error(`❌ [FRONTEND] Forgot password error (${errorTime}ms)`);
      console.error("❌ [FRONTEND] Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      Alert.alert("Lỗi", error.message || "Không thể gửi mã OTP");
    } finally {
      const totalTime = Date.now() - startTime;
      console.log(`⏱️ [FRONTEND] Total time: ${totalTime}ms`);
      setIsLoading(false);
    }
  };

  // Xác thực OTP
  const handleVerifyOTP = async (otp: string) => {
    try {
      setIsLoading(true);
      const response = await verifyOTP(email, otp);

      setResetToken(response.resetToken);
      setStep("reset");

      Alert.alert(
        "Thành công",
        "OTP xác thực thành công. Vui lòng đặt mật khẩu mới"
      );
    } catch (error: any) {
      Alert.alert("Lỗi", error.message || "OTP không hợp lệ");
    } finally {
      setIsLoading(false);
    }
  };

  // Gửi lại OTP
  const handleResendOTP = async () => {
    try {
      setIsLoading(true);
      const response = await forgotPassword(email);
      Alert.alert("Thành công", "Mã OTP mới đã được gửi");
    } catch (error: any) {
      Alert.alert("Lỗi", error.message || "Không thể gửi lại mã OTP");
    } finally {
      setIsLoading(false);
    }
  };

  // Đổi mật khẩu
  const handleChangePassword = async (password: string) => {
    if (!resetToken) {
      Alert.alert("Lỗi", "Token reset không hợp lệ");
      return;
    }

    try {
      setIsLoading(true);
      const response = await resetPassword(resetToken, password);

      Alert.alert("Thành công", response.message, [
        { text: "OK", onPress: () => router.replace("/(auth)/sign-in") },
      ]);
    } catch (error: any) {
      Alert.alert("Lỗi", error.message || "Không thể đặt lại mật khẩu");
    } finally {
      setIsLoading(false);
    }
  };

  const getStepTitle = () => {
    switch (step) {
      case "email":
        return "Forgot Password?";
      case "otp":
        return "Verify OTP";
      case "reset":
        return "Reset Password";
      default:
        return "Forgot Password?";
    }
  };

  const getStepSubtitle = () => {
    switch (step) {
      case "email":
        return "Enter your email to reset password";
      case "otp":
        return "Enter the code sent to your email";
      case "reset":
        return "Enter your new password";
      default:
        return "Enter your email to reset password";
    }
  };

  return (
    <View style={styles.container}>
      {/* Animated Background - Darker colors to match app theme */}
      <LinearGradient
        colors={["#0a0a0a", "#1a1a2e", "#16213e"]}
        style={styles.background}
      >
        {/* Floating circles for decoration */}
        <View style={[styles.circle, styles.circle1]} />
        <View style={[styles.circle, styles.circle2]} />
        <View style={[styles.circle, styles.circle3]} />
      </LinearGradient>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <SafeAreaView style={styles.safeArea}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              style={[
                styles.content,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
                },
              ]}
            >
              {/* Header with logo/title */}
              <View style={styles.header}>
                <View style={styles.logoContainer}>
                  <LinearGradient
                    colors={["#1DB954", "#1ed760"]}
                    style={styles.logoGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.logoIcon}>🔒</Text>
                  </LinearGradient>
                </View>
                <Text style={styles.welcomeText}>{getStepTitle()}</Text>
                <Text style={styles.subtitle}>{getStepSubtitle()}</Text>
              </View>

              {/* Glass Card Container */}
              <View style={styles.cardContainer}>
                <View style={styles.glassCard}>
                  <View style={styles.cardInner}>
                    {step === "email" && (
                      <EmailStep
                        onSubmit={handleSendOTP}
                        isLoading={isLoading}
                      />
                    )}

                    {step === "otp" && (
                      <OTPStep
                        email={email}
                        onSubmit={handleVerifyOTP}
                        onResend={handleResendOTP}
                        isLoading={isLoading}
                      />
                    )}

                    {step === "reset" && (
                      <ResetStep
                        onSubmit={handleChangePassword}
                        isLoading={isLoading}
                      />
                    )}
                  </View>
                </View>
              </View>
            </Animated.View>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0c29",
  },
  background: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: height,
  },
  circle: {
    position: "absolute",
    borderRadius: 1000,
    opacity: 0.1,
  },
  circle1: {
    width: 400,
    height: 400,
    backgroundColor: "#1DB954",
    top: -100,
    right: -100,
  },
  circle2: {
    width: 300,
    height: 300,
    backgroundColor: "#1ed760",
    bottom: -50,
    left: -80,
  },
  circle3: {
    width: 200,
    height: 200,
    backgroundColor: "#535fd7",
    top: height * 0.4,
    right: -50,
  },
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  logoIcon: {
    fontSize: 40,
    color: "#fff",
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 8,
    letterSpacing: 0.5,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "rgba(255, 255, 255, 0.6)",
    fontWeight: "400",
    textAlign: "center",
  },
  cardContainer: {
    marginBottom: 30,
  },
  glassCard: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  cardInner: {
    padding: 24,
  },
});
