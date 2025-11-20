import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "../../contexts/AuthContext";

export default function SignUpForm() {
  const router = useRouter();
  const { signUp, isLoading, error, clearError } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Animation refs
  const nameScaleAnim = useRef(new Animated.Value(1)).current;
  const emailScaleAnim = useRef(new Animated.Value(1)).current;
  const passwordScaleAnim = useRef(new Animated.Value(1)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    clearError();
    return () => {
      clearError();
    };
  }, []);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isFormValid = (): boolean => {
    return (
      name.trim() !== "" &&
      name.trim().length >= 2 &&
      email.trim() !== "" &&
      validateEmail(email) &&
      password.trim() !== "" &&
      password.length >= 6
    );
  };

  const handleSignUp = async () => {
    clearError();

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

    try {
      await signUp({
        username: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      Alert.alert("Thành công", "Đăng ký thành công! Vui lòng đăng nhập.", [
        { text: "OK", onPress: () => router.push("/(auth)/sign-in") },
      ]);
    } catch (err: any) {}
  };

  const handleInputFocus = (
    input: "name" | "email" | "password",
    focused: boolean
  ) => {
    let scaleAnim;
    switch (input) {
      case "name":
        scaleAnim = nameScaleAnim;
        setNameFocused(focused);
        break;
      case "email":
        scaleAnim = emailScaleAnim;
        setEmailFocused(focused);
        break;
      case "password":
        scaleAnim = passwordScaleAnim;
        setPasswordFocused(focused);
        break;
    }

    Animated.spring(scaleAnim, {
      toValue: focused ? 1.02 : 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={styles.formContainer}>
      <View style={styles.form}>
        {/* Name Input */}
        <Animated.View
          style={[
            styles.inputWrapper,
            { transform: [{ scale: nameScaleAnim }] },
          ]}
        >
          <View
            style={[
              styles.inputContainer,
              nameFocused && styles.inputContainerFocused,
            ]}
          >
            <View style={styles.iconContainer}>
              <Feather
                name="user"
                size={20}
                color={nameFocused ? "#1DB954" : "rgba(255,255,255,0.5)"}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor="rgba(255,255,255,0.4)"
              autoCapitalize="words"
              autoCorrect={false}
              value={name}
              onChangeText={setName}
              onFocus={() => handleInputFocus("name", true)}
              onBlur={() => handleInputFocus("name", false)}
            />
          </View>
        </Animated.View>

        {/* Email Input */}
        <Animated.View
          style={[
            styles.inputWrapper,
            { transform: [{ scale: emailScaleAnim }] },
          ]}
        >
          <View
            style={[
              styles.inputContainer,
              emailFocused && styles.inputContainerFocused,
            ]}
          >
            <View style={styles.iconContainer}>
              <Feather
                name="mail"
                size={20}
                color={emailFocused ? "#1DB954" : "rgba(255,255,255,0.5)"}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="rgba(255,255,255,0.4)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              onFocus={() => handleInputFocus("email", true)}
              onBlur={() => handleInputFocus("email", false)}
            />
          </View>
        </Animated.View>

        {/* Password Input */}
        <Animated.View
          style={[
            styles.inputWrapper,
            { transform: [{ scale: passwordScaleAnim }] },
          ]}
        >
          <View
            style={[
              styles.inputContainer,
              passwordFocused && styles.inputContainerFocused,
            ]}
          >
            <View style={styles.iconContainer}>
              <Feather
                name="lock"
                size={20}
                color={passwordFocused ? "#1DB954" : "rgba(255,255,255,0.5)"}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="rgba(255,255,255,0.4)"
              secureTextEntry={secureText}
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              onFocus={() => handleInputFocus("password", true)}
              onBlur={() => handleInputFocus("password", false)}
            />
            <TouchableOpacity
              onPress={() => setSecureText(!secureText)}
              style={styles.eyeIcon}
            >
              <Feather
                name={secureText ? "eye-off" : "eye"}
                size={20}
                color="rgba(255,255,255,0.5)"
              />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>

      {/* Animated Button */}
      <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
        <TouchableOpacity
          onPress={handleSignUp}
          disabled={isLoading || !isFormValid()}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              isLoading || !isFormValid()
                ? ["#4a4a4a", "#2a2a2a"]
                : ["#1DB954", "#1ed760"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              styles.button,
              (isLoading || !isFormValid()) && styles.buttonDisabled,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Create Account</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {error && (
        <View style={styles.globalErrorContainer}>
          <Feather name="alert-circle" size={18} color="#ff6b6b" />
          <Text style={styles.globalErrorText}>{error.message}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    width: "100%",
  },
  form: {
    width: "100%",
    marginBottom: 24,
  },
  inputWrapper: {
    marginBottom: 16,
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
    padding: 8,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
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
  globalErrorContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.3)",
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  globalErrorText: {
    color: "#ff6b6b",
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
    marginLeft: 10,
    lineHeight: 18,
  },
});
