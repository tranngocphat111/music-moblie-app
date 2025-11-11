import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../../contexts/AuthContext";

export default function SignUpForm() {
  const router = useRouter();
  const { signUp, isLoading, error, clearError } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Clear errors khi component unmount
  useEffect(() => {
    return () => {
      clearError();
    };
  }, []);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateForm = (): boolean => {
    let isValid = true;

    // Reset errors
    setNameError("");
    setEmailError("");
    setPasswordError("");

    if (!name.trim()) {
      setNameError("Tên là bắt buộc");
      isValid = false;
    } else if (name.trim().length < 2) {
      setNameError("Tên phải có ít nhất 2 ký tự");
      isValid = false;
    }

    if (!email.trim()) {
      setEmailError("Email là bắt buộc");
      isValid = false;
    } else if (!validateEmail(email)) {
      setEmailError("Email không hợp lệ");
      isValid = false;
    }

    if (!password.trim()) {
      setPasswordError("Mật khẩu là bắt buộc");
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError("Mật khẩu phải có ít nhất 6 ký tự");
      isValid = false;
    }

    return isValid;
  };

  const handleSignUp = async () => {
    // Clear previous errors
    clearError();

    if (!validateForm()) {
      return;
    }

    try {
      await signUp({
        username: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      Alert.alert("Thành công", "Đăng ký thành công!", [
        { text: "OK", onPress: () => router.replace("/(auths)/sign-in") },
      ]);
    } catch (err) {
      // Error đã được handle trong AuthContext
      console.error("Signup error:", err);
    }
  };

  return (
    <View style={styles.formContainer}>
      <View style={styles.form}>
        {/* Name Input */}
        <View style={styles.inputContainer}>
          <Feather
            name="user"
            size={20}
            color="rgba(255,255,255,0.7)"
            style={styles.inputIcon}
          />
          <TextInput
            style={[styles.input, nameError && styles.inputError]}
            placeholder="Name"
            placeholderTextColor="rgba(255,255,255,0.7)"
            autoCapitalize="words"
            autoCorrect={false}
            value={name}
            onChangeText={(text) => {
              setName(text);
              setNameError(""); // Clear error khi user type
            }}
          />
        </View>
        {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}

        {/* E-Mail Input */}
        <View style={styles.inputContainer}>
          <Feather
            name="mail"
            size={20}
            color="rgba(255,255,255,0.7)"
            style={styles.inputIcon}
          />
          <TextInput
            style={[styles.input, emailError && styles.inputError]}
            placeholder="E-Mail"
            placeholderTextColor="rgba(255,255,255,0.7)"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setEmailError(""); // Clear error khi user type
            }}
          />
        </View>
        {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

        {/* Password Input */}
        <View style={styles.inputContainer}>
          <Feather
            name="lock"
            size={20}
            color="rgba(255,255,255,0.7)"
            style={styles.inputIcon}
          />
          <TextInput
            style={[styles.input, passwordError && styles.inputError]}
            placeholder="Password"
            placeholderTextColor="rgba(255,255,255,0.7)"
            secureTextEntry={secureText}
            autoCapitalize="none"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setPasswordError(""); // Clear error khi user type
            }}
          />
          <TouchableOpacity onPress={() => setSecureText(!secureText)}>
            <Feather
              name={secureText ? "eye-off" : "eye"}
              size={20}
              color="rgba(255,255,255,0.7)"
            />
          </TouchableOpacity>
        </View>
        {passwordError ? (
          <Text style={styles.errorText}>{passwordError}</Text>
        ) : null}
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        style={[styles.button, isLoading && styles.buttonDisabled]} // <--- THAY ĐỔI: Thêm style khi đang tải
        onPress={handleSignUp}
        disabled={isLoading} // <--- THAY ĐỔI: Vô hiệu hóa nút khi đang tải
      >
        {isLoading ? ( // <--- THAY ĐỔI: Hiển thị ActivityIndicator khi đang tải
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={styles.buttonText}>SIGN UP</Text>
        )}
      </TouchableOpacity>

      {/* Hiển thị lỗi từ Context nếu có */}
      {error && <Text style={styles.globalErrorText}>{error.message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    width: "100%",
  },
  form: {
    width: "100%",
    marginBottom: 30,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
    height: 50,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: "100%",
    color: "#fff",
    fontSize: 16,
  },
  button: {
    backgroundColor: "#CFFC00",
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: "center",
    marginBottom: 10,
  },
  buttonDisabled: {
    backgroundColor: "#868686",
    opacity: 0.7,
  },
  buttonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "bold",
  },
  errorText: {
    color: "#ff6b6b",
    fontSize: 12,
    marginTop: -10,
    marginBottom: 15,
    marginLeft: 45, // Align với input text
    fontWeight: "500",
  },
  inputError: {
    borderColor: "#ff6b6b",
    borderWidth: 1,
  },
  globalErrorText: {
    color: "#ff6b6b",
    textAlign: "center",
    marginBottom: 20,
    fontSize: 14,
    fontWeight: "500",
  },
});
