import React from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/constants/Colors";

interface SearchResult {
  song_id?: number;
  artist_id?: number;
  title?: string;
  name?: string;
  image_url?: string;
  audio_url?: string;
  artist?: {
    name: string;
  };
  album?: {
    title: string;
  };
  bio?: string;
}

interface SmartSearchResultsProps {
  responseText: string;
  actionType: "PLAY_SONG" | "FIND_ARTIST" | "ADVICE";
  results: SearchResult[];
  onResultPress: (result: SearchResult) => void;
  isLoading?: boolean;
}

const SmartSearchResults: React.FC<SmartSearchResultsProps> = ({
  responseText,
  actionType,
  results,
  onResultPress,
  isLoading = false,
}) => {
  const renderSongItem = ({ item }: { item: SearchResult }) => (
    <TouchableOpacity
      style={styles.songItem}
      onPress={() => onResultPress(item)}
    >
      <Image
        source={{ uri: item.image_url || "https://via.placeholder.com/60" }}
        style={styles.songImage}
      />
      <View style={styles.songInfo}>
        <Text style={styles.songTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.songArtist} numberOfLines={1}>
          {item.artist?.name}
        </Text>
        {item.album?.title && (
          <Text style={styles.songAlbum} numberOfLines={1}>
            {item.album.title}
          </Text>
        )}
      </View>
      <Ionicons name="play-circle" size={32} color={COLORS.accent} />
    </TouchableOpacity>
  );

  const renderArtistItem = ({ item }: { item: SearchResult }) => (
    <TouchableOpacity
      style={styles.artistItem}
      onPress={() => onResultPress(item)}
    >
      <Image
        source={{ uri: item.image_url || "https://via.placeholder.com/80" }}
        style={styles.artistImage}
      />
      <View style={styles.artistInfo}>
        <Text style={styles.artistName}>{item.name}</Text>
        {item.bio && (
          <Text style={styles.artistBio} numberOfLines={2}>
            {item.bio}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={24} color={COLORS.secondaryText} />
    </TouchableOpacity>
  );

  const getActionIcon = () => {
    switch (actionType) {
      case "PLAY_SONG":
        return "musical-notes";
      case "FIND_ARTIST":
        return "person";
      case "ADVICE":
        return "bulb";
      default:
        return "information-circle";
    }
  };

  return (
    <View style={styles.container}>
      {/* AI Response Card */}
      <View style={styles.responseCard}>
        <View style={styles.responseHeader}>
          <Ionicons name={getActionIcon()} size={24} color={COLORS.accent} />
          <Text style={styles.responseTitle}>Trợ lý AI</Text>
        </View>
        <Text style={styles.responseText}>{responseText}</Text>
      </View>

      {/* Results List */}
      {results && results.length > 0 && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsTitle}>
            {actionType === "PLAY_SONG" && "🎵 Kết quả tìm kiếm"}
            {actionType === "FIND_ARTIST" && "🎤 Nghệ sĩ"}
            {actionType === "ADVICE" && "💡 Gợi ý"}
          </Text>
          <FlatList
            data={results}
            keyExtractor={(item) =>
              item.song_id?.toString() ||
              item.artist_id?.toString() ||
              Math.random().toString()
            }
            renderItem={
              actionType === "PLAY_SONG" ? renderSongItem : renderArtistItem
            }
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      )}

      {/* No Results */}
      {results && results.length === 0 && actionType !== "ADVICE" && (
        <View style={styles.noResults}>
          <Ionicons name="sad-outline" size={48} color={COLORS.secondaryText} />
          <Text style={styles.noResultsText}>
            Không tìm thấy kết quả phù hợp
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  responseCard: {
    backgroundColor: COLORS.card,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  responseHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  responseTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginLeft: 8,
  },
  responseText: {
    fontSize: 15,
    color: COLORS.primaryText,
    lineHeight: 22,
  },
  resultsContainer: {
    marginTop: 8,
    paddingHorizontal: 16,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 12,
  },
  separator: {
    height: 12,
  },
  // Song Item Styles
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 12,
  },
  songImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  songInfo: {
    flex: 1,
    marginLeft: 12,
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
    marginBottom: 2,
  },
  songAlbum: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  // Artist Item Styles
  artistItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 12,
  },
  artistImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  artistInfo: {
    flex: 1,
    marginLeft: 12,
  },
  artistName: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  artistBio: {
    fontSize: 14,
    color: COLORS.secondaryText,
    lineHeight: 20,
  },
  // No Results
  noResults: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  noResultsText: {
    fontSize: 16,
    color: COLORS.secondaryText,
    marginTop: 12,
  },
});

export default SmartSearchResults;
