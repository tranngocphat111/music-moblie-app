import React, { useState, useEffect } from "react";
import { View, StyleSheet, Alert } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { forgotPassword, resetPassword } from "@/services/authService";

// Import các component con
import ForgotPasswordHeader from "../../components/auth/ForgotPasswordHeader";
import EmailStep from "../../components/auth/EmailStep";
import ResetStep from "../../components/auth/ResetStep";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();

  // 'email' | 'reset'
  const [step, setStep] = useState<"email" | "reset">("email");
  const [resetToken, setResetToken] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  // Check if there's a token in URL (from email link)
  useEffect(() => {
    if (token && typeof token === "string") {
      console.log("✅ Token từ email link:", token);
      setResetToken(token);
      setStep("reset");
    }
  }, [token]);

  // Gửi link reset
  const handleSendLink = async (email: string) => {
    try {
      setIsLoading(true);
      console.log("🔍 Email được gửi đến API:", email);
      const response = await forgotPassword(email);
      console.log("✅ Response từ API:", response);

      if (response.resetToken) {
        setResetToken(response.resetToken);
        Alert.alert(
          "Thành công",
          "Token đã được tạo. Bạn có thể đặt lại mật khẩu ngay.",
          [{ text: "Tiếp tục", onPress: () => setStep("reset") }]
        );
      } else {
        Alert.alert(
          "Đã gửi email",
          response.message ||
            "Vui lòng kiểm tra email để lấy link reset password"
        );
      }
    } catch (error: any) {
      console.error("Forgot password error:", error);
      Alert.alert("Lỗi", error.message || "Không thể gửi email reset");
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

  return (
    <LinearGradient
      colors={["#1DB954", "#0d5c2f", "#0a3d1f", "#121212"]}
      locations={[0, 0.3, 0.6, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <ForgotPasswordHeader onBackPress={() => router.back()} />

          {step === "email" && (
            <EmailStep onSubmit={handleSendLink} isLoading={isLoading} />
          )}

          {step === "reset" && (
            <ResetStep onSubmit={handleChangePassword} isLoading={isLoading} />
          )}
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    // justifyContent: "center", // Header đã xử lý padding
    paddingHorizontal: 30,
  },
});
