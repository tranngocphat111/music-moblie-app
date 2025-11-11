import { COLORS } from "@/constants/Colors";
import { LinearGradient } from "expo-linear-gradient";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  albumCover: {
    width: 280,
    height: 280,
    borderRadius: 16,
    alignSelf: "center",
    marginTop: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  albumInfo: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  albumTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: COLORS.primaryText,
    marginBottom: 16,
    textAlign: "center",
  },
  albumDescription: {
    fontSize: 14,
    color: COLORS.secondaryText,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 8,
  },
  showMoreButton: {
    alignSelf: "center",
  },
  showMoreText: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: "600",
  },
  songList: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  songNumber: {
    width: 24,
    fontSize: 16,
    color: COLORS.secondaryText,
    fontWeight: "600",
  },
  songCover: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginHorizontal: 12,
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: COLORS.secondaryText,
  },
  moreButton: {
    padding: 8,
  },
});

// Dữ liệu giả cho demo
const albumData: any = {
  "1": {
    id: "1",
    title: "Rescue Me",
    artist: "One Republic",
    image: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=400",
    description:
      "It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout. The point of using Lorem Ipsum is that it...",
    songs: [
      {
        id: "1",
        number: "01",
        title: "Nice For What",
        artist: "Many Jone",
        image:
          "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=200",
      },
      {
        id: "2",
        number: "02",
        title: "Where can I get some ?",
        artist: "Many Wokiy",
        image:
          "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=200",
      },
      {
        id: "3",
        number: "03",
        title: "Why do we use it ?",
        artist: "Alan Walker",
        image:
          "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=200",
      },
    ],
  },
  "2": {
    id: "2",
    title: "Sunflower",
    artist: "Post Malone",
    image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400",
    description:
      "A collection of amazing tracks from Post Malone featuring his unique style and sound.",
    songs: [
      {
        id: "1",
        number: "01",
        title: "Sunflower",
        artist: "Post Malone",
        image:
          "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200",
      },
    ],
  },
};

const AlbumDetailScreen: React.FC = () => {
  const { id } = useLocalSearchParams();
  const [showFullDescription, setShowFullDescription] = React.useState(false);

  // Lấy dữ liệu album theo id
  const album = albumData[id as string] || albumData["1"];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <LinearGradient
        colors={["#1E3A8A", "#1E40AF", "#1E3A8A", "#121212"]}
        locations={[0, 0.2, 0.4, 0.7]}
        style={styles.gradient}
      >
        <ScrollView
          style={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons
                name="chevron-back"
                size={24}
                color={COLORS.primaryText}
              />
            </TouchableOpacity>
          </View>

          {/* Album Cover */}
          <Image source={{ uri: album.image }} style={styles.albumCover} />

          {/* Album Info */}
          <View style={styles.albumInfo}>
            <Text style={styles.albumTitle}>{album.title}</Text>

            <Text
              style={styles.albumDescription}
              numberOfLines={showFullDescription ? undefined : 3}
            >
              {album.description}
            </Text>

            <TouchableOpacity
              style={styles.showMoreButton}
              onPress={() => setShowFullDescription(!showFullDescription)}
            >
              <Text style={styles.showMoreText}>
                {showFullDescription ? "Show less" : "Show more"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Song List */}
          <View style={styles.songList}>
            {album.songs.map((song: any) => (
              <TouchableOpacity key={song.id} style={styles.songItem}>
                <Text style={styles.songNumber}>{song.number}</Text>
                <Image source={{ uri: song.image }} style={styles.songCover} />
                <View style={styles.songInfo}>
                  <Text style={styles.songTitle} numberOfLines={1}>
                    {song.title}
                  </Text>
                  <Text style={styles.songArtist} numberOfLines={1}>
                    {song.artist}
                  </Text>
                </View>
                <TouchableOpacity style={styles.moreButton}>
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={20}
                    color={COLORS.secondaryText}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

export default AlbumDetailScreen;
