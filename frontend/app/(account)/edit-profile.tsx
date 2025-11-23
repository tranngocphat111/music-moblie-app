import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "@/contexts/AuthContext";
import { API_URL } from "@/constants/Api";

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const [username, setUsername] = useState(user?.username || "");
  const [avatarUri, setAvatarUri] = useState(user?.avatar_url || "");
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Avatar mặc định đẹp hơn với gradient background
  const DEFAULT_AVATAR_URI =
    "https://api.dicebear.com/7.x/personas/svg?seed=MusicLover&backgroundColor=1db954&clothingColor=ffffff&hairColor=000000";
  const displayAvatar =
    !imageError && avatarUri ? avatarUri : DEFAULT_AVATAR_URI;

  const pickImage = async () => {
    try {
      // Request permission
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please allow access to your photos to change your avatar."
        );
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        // Show preview immediately
        setAvatarUri(asset.uri);
        setImageError(false);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const takePhoto = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestCameraPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Please allow camera access to take a photo."
        );
        return;
      }

      // Launch camera
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setAvatarUri(asset.uri);
        setImageError(false);
      }
    } catch (error) {
      console.error("Error taking photo:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      "Change Avatar",
      "Choose an option",
      [
        {
          text: "Take Photo",
          onPress: takePhoto,
        },
        {
          text: "Choose from Library",
          onPress: pickImage,
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ],
      { cancelable: true }
    );
  };

  const uploadImageToCloudinary = async (imageUri: string): Promise<string> => {
    try {
      console.log("📤 Starting Cloudinary upload:", imageUri);

      // Create form data
      const formData = new FormData();

      // Get file extension
      const uriParts = imageUri.split(".");
      const fileType = uriParts[uriParts.length - 1];

      // For React Native, we need to use proper file object
      const file = {
        uri: imageUri,
        name: `avatar_${Date.now()}.${fileType}`,
        type: `image/${fileType}`,
      };

      formData.append("file", file as any);
      formData.append("upload_preset", "ml_default"); // Make sure this preset exists in Cloudinary
      formData.append("folder", "music-app/avatars"); // Optional: organize uploads

      console.log("📤 Uploading to Cloudinary...");

      // Upload to Cloudinary
      const response = await fetch(
        "https://api.cloudinary.com/v1_1/dore7mm2y/image/upload",
        {
          method: "POST",
          body: formData,
          // DON'T set Content-Type header - let browser add it with boundary
        }
      );

      const data = await response.json();
      console.log("📥 Cloudinary response:", {
        status: response.status,
        hasUrl: !!data.secure_url,
      });

      if (!response.ok) {
        console.error("❌ Cloudinary error:", data);
        throw new Error(data.error?.message || "Failed to upload image");
      }

      console.log("✅ Image uploaded successfully:", data.secure_url);
      return data.secure_url;
    } catch (error: any) {
      console.error("❌ Cloudinary upload error:", error);
      throw new Error(error.message || "Failed to upload image to cloud");
    }
  };

  const handleSave = async () => {
    if (!username.trim()) {
      Alert.alert("Error", "Username cannot be empty");
      return;
    }

    try {
      setIsLoading(true);

      let finalAvatarUrl = user?.avatar_url || "";

      // Upload new avatar if changed
      if (avatarUri !== user?.avatar_url && avatarUri.startsWith("file://")) {
        try {
          finalAvatarUrl = await uploadImageToCloudinary(avatarUri);
        } catch (uploadError) {
          Alert.alert(
            "Warning",
            "Failed to upload avatar. Profile will be updated without avatar change."
          );
          finalAvatarUrl = user?.avatar_url || "";
        }
      } else {
        finalAvatarUrl = avatarUri;
      }

      // Update profile via API
      const response = await fetch(`${API_URL}/users/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user?.token}`,
        },
        body: JSON.stringify({
          username,
          avatar_url: finalAvatarUrl,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update profile");
      }

      const updatedUser = await response.json();

      // Update local user context - preserve token from current user
      // Add timestamp to avatar URL to force re-fetch from cache
      const avatarUrlWithCache = updatedUser.avatar_url
        ? `${updatedUser.avatar_url}?t=${Date.now()}`
        : updatedUser.avatar_url;

      updateUser({
        _id: user?._id || updatedUser._id,
        username: updatedUser.username,
        email: user?.email || updatedUser.email,
        avatar_url: avatarUrlWithCache,
        token: user?.token, // Preserve existing token
      });

      console.log("✅ Profile updated with avatar:", avatarUrlWithCache);

      Alert.alert("Success", "Profile updated successfully!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error: any) {
      console.error("Update profile error:", error);
      Alert.alert("Error", error.message || "Failed to update profile");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#121212", "#0a0a0a", "#000000"]}
        style={styles.background}
      />

      <SafeAreaView style={styles.flex} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Edit Profile</Text>
          <View style={styles.placeholder} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.flex}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Avatar Section */}
            <View style={styles.avatarSection}>
              <TouchableOpacity
                onPress={showImageOptions}
                style={styles.avatarContainer}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={["#1DB954", "#1ed760"]}
                  style={styles.avatarGlow}
                />
                {!imageError && displayAvatar ? (
                  <Image
                    source={{ uri: displayAvatar }}
                    style={styles.avatar}
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons name="person" size={60} color="#1DB954" />
                  </View>
                )}
                <View style={styles.cameraIconContainer}>
                  <Ionicons name="camera" size={20} color="#fff" />
                </View>
              </TouchableOpacity>
              <Text style={styles.changePhotoText}>Tap to change photo</Text>
            </View>

            {/* Form Section */}
            <View style={styles.formSection}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Username</Text>
                <View style={styles.inputContainer}>
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color="rgba(255,255,255,0.4)"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={username}
                    onChangeText={setUsername}
                    placeholder="Enter username"
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <View style={[styles.inputContainer, styles.disabledInput]}>
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color="rgba(255,255,255,0.4)"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.input, styles.disabledText]}
                    value={user?.email}
                    editable={false}
                    placeholderTextColor="rgba(255,255,255,0.3)"
                  />
                </View>
                <Text style={styles.helperText}>Email cannot be changed</Text>
              </View>
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[
                styles.saveButton,
                isLoading && styles.saveButtonDisabled,
              ]}
              onPress={handleSave}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={isLoading ? ["#666", "#444"] : ["#1DB954", "#1ed760"]}
                style={styles.saveButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={22} color="#fff" />
                    <Text style={styles.saveButtonText}>Save Changes</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  background: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  avatarSection: {
    alignItems: "center",
    paddingVertical: 40,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 12,
  },
  avatarGlow: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    top: -10,
    left: -10,
    opacity: 0.3,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: "#1DB954",
    backgroundColor: "rgba(29, 185, 84, 0.1)",
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: "#1DB954",
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  cameraIconContainer: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1DB954",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#121212",
  },
  changePhotoText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.6)",
    fontWeight: "500",
  },
  formSection: {
    paddingHorizontal: 20,
    gap: 24,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: 4,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingHorizontal: 16,
    height: 52,
  },
  disabledInput: {
    backgroundColor: "rgba(255, 255, 255, 0.02)",
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: "#fff",
    fontWeight: "500",
  },
  disabledText: {
    color: "rgba(255, 255, 255, 0.4)",
  },
  helperText: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.4)",
    marginTop: 4,
  },
  saveButton: {
    marginHorizontal: 20,
    marginTop: 32,
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
});
