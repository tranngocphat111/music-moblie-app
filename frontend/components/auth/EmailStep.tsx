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

type EmailStepProps = {
  onSubmit: (email: string) => void | Promise<void>;
  isLoading?: boolean;
};

export default function EmailStep({
  onSubmit,
  isLoading = false,
}: EmailStepProps) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [focused, setFocused] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = () => {
    setEmailError("");

    // Button animation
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

    if (!email.trim()) {
      setEmailError("Email is required");
      return;
    }

    if (!validateEmail(email)) {
      setEmailError("Invalid email address");
      return;
    }

    onSubmit(email.trim().toLowerCase());
  };

  const handleFocus = (isFocused: boolean) => {
    setFocused(isFocused);
    Animated.spring(scaleAnim, {
      toValue: isFocused ? 1.02 : 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={styles.form}>
      <Animated.View
        style={[styles.inputWrapper, { transform: [{ scale: scaleAnim }] }]}
      >
        <View
          style={[
            styles.inputContainer,
            focused && styles.inputContainerFocused,
            emailError && styles.inputError,
          ]}
        >
          <View style={styles.iconContainer}>
            <Feather
              name="mail"
              size={20}
              color={focused ? "#1DB954" : "rgba(255,255,255,0.5)"}
            />
          </View>
          <TextInput
            style={styles.input}
            placeholder="Email Address"
            placeholderTextColor="rgba(255,255,255,0.4)"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setEmailError("");
            }}
            onFocus={() => handleFocus(true)}
            onBlur={() => handleFocus(false)}
            editable={!isLoading}
          />
        </View>
      </Animated.View>

      {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

      <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={isLoading ? ["#4a4a4a", "#2a2a2a"] : ["#1DB954", "#1ed760"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.button, isLoading && styles.buttonDisabled]}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Send Reset Link</Text>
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
