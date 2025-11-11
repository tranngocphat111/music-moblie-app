import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";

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

  const handleChangePassword = () => {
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
      <View style={[styles.inputContainer, passwordError && styles.inputError]}>
        <Feather name="lock" size={20} color="#333" style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#666"
          secureTextEntry={secureText}
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setPasswordError("");
          }}
          editable={!isLoading}
        />
        <TouchableOpacity onPress={() => setSecureText(!secureText)}>
          <Feather
            name={secureText ? "eye-off" : "eye"}
            size={20}
            color="#333"
          />
        </TouchableOpacity>
      </View>
      {passwordError ? (
        <Text style={styles.errorText}>{passwordError}</Text>
      ) : null}

      {/* Confirm Password Input */}
      <View style={[styles.inputContainer, confirmError && styles.inputError]}>
        <Feather name="lock" size={20} color="#333" style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="Confirm Password"
          placeholderTextColor="#666"
          secureTextEntry={secureTextConfirm}
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            setConfirmError("");
          }}
          editable={!isLoading}
        />
        <TouchableOpacity
          onPress={() => setSecureTextConfirm(!secureTextConfirm)}
        >
          <Feather
            name={secureTextConfirm ? "eye-off" : "eye"}
            size={20}
            color="#333"
          />
        </TouchableOpacity>
      </View>
      {confirmError ? (
        <Text style={styles.errorText}>{confirmError}</Text>
      ) : null}

      <TouchableOpacity
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleChangePassword}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={styles.buttonText}>CHANGE PASSWORD</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    width: "100%",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAEAEA",
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
    height: 50,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: "100%",
    color: "#000",
    fontSize: 16,
  },
  inputError: {
    borderColor: "#ff6b6b",
    borderWidth: 2,
  },
  errorText: {
    color: "#ff6b6b",
    fontSize: 12,
    marginTop: -10,
    marginBottom: 15,
    marginLeft: 45,
    fontWeight: "500",
  },
  button: {
    backgroundColor: "#CFFC00",
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: "center",
    marginTop: 10,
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
});
