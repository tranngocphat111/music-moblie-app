import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

type ResetStepProps = {
  onSubmit: (password: string) => void | Promise<void>;
  isLoading?: boolean;
};

export default function ResetStep({
  onSubmit,
  isLoading = false,
}: ResetStepProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [secureTextConfirm, setSecureTextConfirm] = useState(true);
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);

  const passwordScaleAnim = useRef(new Animated.Value(1)).current;
  const confirmScaleAnim = useRef(new Animated.Value(1)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  const handleInputFocus = (
    setFocused: (focused: boolean) => void,
    scaleAnim: Animated.Value,
    focused: boolean
  ) => {
    setFocused(focused);
    Animated.spring(scaleAnim, {
      toValue: focused ? 1.02 : 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const handleChangePassword = () => {
    // Button press animation
    Animated.sequence([
      Animated.timing(buttonScaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Reset errors
    setPasswordError("");
    setConfirmError("");

    if (!password.trim()) {
      setPasswordError("Mật khẩu là bắt buộc");
      return;
    }

    if (password.length < 6) {
      setPasswordError("Mật khẩu phải có ít nhất 6 ký tự");
      return;
    }

    if (!confirmPassword.trim()) {
      setConfirmError("Vui lòng xác nhận mật khẩu");
      return;
    }

    if (password !== confirmPassword) {
      setConfirmError("Mật khẩu không khớp");
      return;
    }

    onSubmit(password);
  };

  return (
    <View style={styles.form}>
      {/* Password Input */}
      <View style={styles.inputWrapper}>
        <Animated.View
          style={[
            styles.inputContainer,
            passwordFocused && styles.inputContainerFocused,
            passwordError && styles.inputError,
            { transform: [{ scale: passwordScaleAnim }] },
          ]}
        >
          <View style={styles.iconContainer}>
            <Feather name="lock" size={20} color="#1DB954" />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Mật khẩu mới"
            placeholderTextColor="rgba(255, 255, 255, 0.4)"
            secureTextEntry={secureText}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setPasswordError("");
            }}
            onFocus={() =>
              handleInputFocus(setPasswordFocused, passwordScaleAnim, true)
            }
            onBlur={() =>
              handleInputFocus(setPasswordFocused, passwordScaleAnim, false)
            }
            editable={!isLoading}
          />
          <TouchableOpacity
            onPress={() => setSecureText(!secureText)}
            style={styles.eyeIcon}
          >
            <Feather
              name={secureText ? "eye-off" : "eye"}
              size={20}
              color="rgba(255, 255, 255, 0.6)"
            />
          </TouchableOpacity>
        </Animated.View>
        {passwordError ? (
          <Text style={styles.errorText}>{passwordError}</Text>
        ) : null}
      </View>

      {/* Confirm Password Input */}
      <View style={styles.inputWrapper}>
        <Animated.View
          style={[
            styles.inputContainer,
            confirmFocused && styles.inputContainerFocused,
            confirmError && styles.inputError,
            { transform: [{ scale: confirmScaleAnim }] },
          ]}
        >
          <View style={styles.iconContainer}>
            <Feather name="lock" size={20} color="#1DB954" />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Xác nhận mật khẩu"
            placeholderTextColor="rgba(255, 255, 255, 0.4)"
            secureTextEntry={secureTextConfirm}
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              setConfirmError("");
            }}
            onFocus={() =>
              handleInputFocus(setConfirmFocused, confirmScaleAnim, true)
            }
            onBlur={() =>
              handleInputFocus(setConfirmFocused, confirmScaleAnim, false)
            }
            editable={!isLoading}
          />
          <TouchableOpacity
            onPress={() => setSecureTextConfirm(!secureTextConfirm)}
            style={styles.eyeIcon}
          >
            <Feather
              name={secureTextConfirm ? "eye-off" : "eye"}
              size={20}
              color="rgba(255, 255, 255, 0.6)"
            />
          </TouchableOpacity>
        </Animated.View>
        {confirmError ? (
          <Text style={styles.errorText}>{confirmError}</Text>
        ) : null}
      </View>

      <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
        <TouchableOpacity
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleChangePassword}
          disabled={isLoading}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={["#1DB954", "#1ed760"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.button}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Đổi mật khẩu</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    width: "100%",
  },
  inputWrapper: {
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  inputContainerFocused: {
    borderColor: "#1DB954",
    backgroundColor: "rgba(29, 185, 84, 0.05)",
  },
  iconContainer: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    height: "100%",
    color: "#fff",
    fontSize: 15,
    fontWeight: "500",
  },
  eyeIcon: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  inputError: {
    borderColor: "#ff6b6b",
  },
  errorText: {
    color: "#ff6b6b",
    fontSize: 13,
    marginBottom: 16,
    marginLeft: 4,
    fontWeight: "500",
  },
  button: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  buttonDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
