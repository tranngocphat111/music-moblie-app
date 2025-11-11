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
  FlatList,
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
    justifyContent: "space-between",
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
  artistCover: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignSelf: "center",
    marginTop: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  artistInfo: {
    paddingHorizontal: 24,
    marginBottom: 24,
    alignItems: "center",
  },
  artistName: {
    fontSize: 36,
    fontWeight: "bold",
    color: COLORS.primaryText,
    marginBottom: 20,
    textAlign: "center",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 40,
    marginBottom: 16,
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.primaryText,
  },
  statLabel: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginTop: 4,
  },
  artistDescription: {
    fontSize: 14,
    color: COLORS.secondaryText,
    lineHeight: 20,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: COLORS.primaryText,
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 16,
  },
  songList: {
    paddingHorizontal: 16,
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  songCover: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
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
  songViews: {
    fontSize: 14,
    color: COLORS.secondaryText,
  },
  playButton: {
    padding: 8,
    marginRight: 8,
  },
  albumSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  albumCard: {
    width: 140,
    marginRight: 12,
  },
  albumImage: {
    width: 140,
    height: 140,
    borderRadius: 12,
    marginBottom: 8,
  },
  albumTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 2,
  },
  albumArtist: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  mvSection: {
    paddingHorizontal: 16,
    marginBottom: 40,
  },
  mvCard: {
    width: 280,
    marginRight: 12,
  },
  mvImage: {
    width: 280,
    height: 160,
    borderRadius: 12,
    marginBottom: 8,
  },
  mvTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 2,
  },
  mvArtist: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
});

// Dữ liệu giả cho demo
const artistData: any = {
  "1": {
    id: "1",
    name: "Suji Wong",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
    playlists: 22,
    followers: "360 K",
    following: 56,
    description:
      "It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.",
    songs: [
      {
        id: "1",
        title: "Nice For What",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=200",
      },
      {
        id: "2",
        title: "Where can I get some ?",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200",
      },
      {
        id: "3",
        title: "Why do we use it ?",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200",
      },
    ],
    albums: [
      {
        id: "1",
        title: "That XX",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=200",
      },
      {
        id: "2",
        title: "Beef It",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200",
      },
      {
        id: "3",
        title: "Studio",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200",
      },
    ],
    mvs: [
      {
        id: "1",
        title: "Run Run Run",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=400&h=200",
      },
      {
        id: "2",
        title: "Rulla and Reme",
        artist: "Suji Wong",
        image:
          "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=200",
      },
    ],
  },
};

const ArtistDetailScreen: React.FC = () => {
  const { id } = useLocalSearchParams();

  // Lấy dữ liệu artist theo id
  const artist = artistData[id as string] || artistData["1"];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <LinearGradient
        colors={["#2F7C6E", "#1E5F52", "#134E41", "#121212"]}
        locations={[0, 0.2, 0.4, 0.6]}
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

          {/* Artist Cover */}
          <Image source={{ uri: artist.image }} style={styles.artistCover} />

          {/* Artist Info */}
          <View style={styles.artistInfo}>
            <Text style={styles.artistName}>{artist.name}</Text>

            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{artist.albums.length}</Text>
                <Text style={styles.statLabel}>Albums</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{artist.songs.length}</Text>
                <Text style={styles.statLabel}>Songs</Text>
              </View>
            </View>

            <Text style={styles.artistDescription}>{artist.description}</Text>
          </View>

          {/* Songs Section */}
          <Text style={styles.sectionTitle}>Song</Text>
          <View style={styles.songList}>
            {artist.songs.map((song: any) => (
              <TouchableOpacity key={song.id} style={styles.songItem}>
                <Image source={{ uri: song.image }} style={styles.songCover} />
                <View style={styles.songInfo}>
                  <Text style={styles.songTitle} numberOfLines={1}>
                    {song.title}
                  </Text>
                  <Text style={styles.songViews} numberOfLines={1}>
                    {song.artist}
                  </Text>
                </View>
                <TouchableOpacity style={styles.playButton}>
                  <Ionicons
                    name="play-circle"
                    size={32}
                    color={COLORS.accent}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>

          {/* Albums Section */}
          <Text style={styles.sectionTitle}>Album</Text>
          <FlatList
            data={artist.albums}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.albumSection}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.albumCard}>
                <Image source={{ uri: item.image }} style={styles.albumImage} />
                <Text style={styles.albumTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.albumArtist} numberOfLines={1}>
                  {item.artist}
                </Text>
              </TouchableOpacity>
            )}
          />

          {/* MV Section */}
          <Text style={styles.sectionTitle}>MV</Text>
          <FlatList
            data={artist.mvs}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.mvSection}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.mvCard}>
                <Image source={{ uri: item.image }} style={styles.mvImage} />
                <Text style={styles.mvTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.mvArtist} numberOfLines={1}>
                  {item.artist}
                </Text>
              </TouchableOpacity>
            )}
          />
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

export default ArtistDetailScreen;
