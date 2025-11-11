import { COLORS } from "@/constants/Colors";
import { useAudio } from "@/contexts/AudioContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFetchSongs } from "@/hooks/useFetchSongs";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SongOptionsMenu } from "./SongOptionsMenu";
import SectionHeader from "./SectionHeader";

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 10,
  },
  errorText: {
    color: COLORS.error,
    textAlign: "center",
    fontSize: 16,
    marginVertical: 20,
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    padding: 8,
    borderRadius: 8,
  },
  selectedSongItem: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  songIndex: {
    fontSize: 16,
    color: COLORS.secondaryText,
    width: 30,
  },
  songImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  songTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  songTitle: {
    fontSize: 16,
    color: COLORS.primaryText,
    fontWeight: "500",
  },
  songArtist: {
    fontSize: 14,
    color: COLORS.secondaryText,
  },
});

const RecentlyMusic: React.FC = () => {
  const { songs, isLoading, error } = useFetchSongs();
  const audio = useAudio();
  const { user } = useAuth();
  const [selectedSong, setSelectedSong] = useState<any>(null);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);

  const handleOptionsPress = (song: any, e: any) => {
    e.stopPropagation();
    console.log("Options pressed for song:", song.title);
    console.log("User:", user);
    console.log("User ID:", user?.user_id);
    
    if (!user || !user.user_id) {
      Alert.alert("Login Required", "Please login to use playlist features");
      return;
    }
    
    setSelectedSong(song);
    setShowOptionsMenu(true);
  };

  return (
    <View style={styles.sectionContainer}>
      <SectionHeader title="Recently Music" />

      {isLoading && (
        <ActivityIndicator
          size="large"
          color={COLORS.accent}
          style={{ marginVertical: 20 }}
        />
      )}

      {error && (
        <Text style={styles.errorText}>Error loading music: {error}</Text>
      )}

      {!isLoading &&
        !error &&
        songs.map((item, index) => (
          <TouchableOpacity
            key={`${item._id ?? item.song_id ?? index}`}
            style={[
              styles.songItem,
              audio.currentSong?.song_id === item.song_id && styles.selectedSongItem,
            ]}
            onPress={async () => {
              try {
                await audio.playSong(item, index, songs);
              } catch (e) {
                console.error("Failed to play song from RecentlyMusic", e);
              }
            }}
          >
            <Text style={styles.songIndex}>{`${index + 1}`}</Text>
            <Image source={{ uri: item.image_url }} style={styles.songImage} />
            <View style={styles.songTextContainer}>
              <Text style={styles.songTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.songArtist}>
                {item.artist?.name ?? "Unknown Artist"}
              </Text>
            </View>
            <TouchableOpacity onPress={(e) => handleOptionsPress(item, e)}>
              <Feather
                name="more-horizontal"
                size={24}
                color={COLORS.primaryText}
              />
            </TouchableOpacity>
          </TouchableOpacity>
        ))}

      {selectedSong && (
        <SongOptionsMenu
          song={selectedSong}
          userEmail={user?.email || ""}
          visible={showOptionsMenu}
          onClose={() => setShowOptionsMenu(false)}
        />
      )}
    </View>
  );
};

export default RecentlyMusic;
