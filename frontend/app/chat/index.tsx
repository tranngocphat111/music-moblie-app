import { useAudio } from "@/contexts/AudioContext";
import { useChat, type ChatMessage } from "@/contexts/ChatContext";
import type { Song } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Animated Equalizer Bar Component
const AnimatedEqualizerBar = ({ delay }: { delay: number }) => {
  const heightAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(heightAnim, {
          toValue: 1,
          duration: 300 + delay,
          useNativeDriver: false,
        }),
        Animated.timing(heightAnim, {
          toValue: 0.3,
          duration: 300 + delay,
          useNativeDriver: false,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  const animatedHeight = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["30%", "100%"],
  });

  return (
    <Animated.View
      style={{
        width: 3,
        height: animatedHeight,
        backgroundColor: "#1DB954",
        borderRadius: 2,
      }}
    />
  );
};

// Animated Play Icon Component
const AnimatedPlayIcon = ({ isCurrentlyPlaying }: { isCurrentlyPlaying: boolean }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isCurrentlyPlaying) {
      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.2,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      scaleAnim.setValue(1);
    }
  }, [isCurrentlyPlaying]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Ionicons
        name={isCurrentlyPlaying ? "pause-circle" : "play-circle"}
        size={40}
        color="#1DB954"
      />
    </Animated.View>
  );
};

export default function ChatScreen() {
  const router = useRouter();
  const { messages, isLoading, sendMessage, getSuggestions, startNewChat } = useChat();
  const { playSong, currentSong, isPlaying, togglePlayPause } = useAudio();
  const [inputMessage, setInputMessage] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([
    "🎵 Gợi ý bài hát hot nhất",
    "🎤 Tìm bài hát của Sơn Tùng M-TP",
    "💿 Cho tôi nghe nhạc ballad",
    "🔥 Top bài hát trending",
    "🎸 Nghệ sĩ nổi bật tuần này",
    "🎹 Nhạc Việt mới nhất",
  ]);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    loadSuggestions();
  }, []);

  useEffect(() => {
    // Auto scroll to bottom when new messages arrive
    if (messages.length > 0 && flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const loadSuggestions = async () => {
    const sugg = await getSuggestions();
    setSuggestions(sugg);
  };

  const handleSend = async () => {
    if (!inputMessage.trim() || isLoading) return;
    const msg = inputMessage;
    setInputMessage("");
    await sendMessage(msg);
  };

  const handleSuggestionPress = async (suggestion: string) => {
    setInputMessage("");
    await sendMessage(suggestion);
  };

  const handlePlaySong = async (song: Song, songs: Song[]) => {
    // Nếu đang phát bài này, toggle pause/play
    if (currentSong?.song_id === song.song_id) {
      await togglePlayPause();
      return;
    }
    // Nếu không, phát bài mới
    const index = songs.findIndex((s) => s.song_id === song.song_id);
    await playSong(song, index >= 0 ? index : 0, songs);
  };

  const renderSongCard = (song: Song, allSongs: Song[]) => {
    const isCurrentlyPlaying = currentSong?.song_id === song.song_id && isPlaying;
    const isCurrentSong = currentSong?.song_id === song.song_id;

    return (
      <TouchableOpacity
        key={song.song_id}
        style={[
          styles.songCard,
          isCurrentSong && styles.songCardPlaying,
        ]}
        onPress={() => handlePlaySong(song, allSongs)}
        activeOpacity={0.7}
      >
        <Image source={{ uri: song.image_url }} style={styles.songImage} />
        <View style={styles.songInfo}>
          <Text
            style={[
              styles.songTitle,
              isCurrentlyPlaying && styles.songTitlePlaying,
            ]}
            numberOfLines={1}
          >
            {song.title}
          </Text>
          <Text style={styles.songArtist} numberOfLines={1}>
            {song.artist?.name || "Unknown Artist"}
          </Text>
          <Text style={styles.songAlbum} numberOfLines={1}>
            {song.album?.title || ""}
          </Text>
        </View>
        {isCurrentlyPlaying && (
          <View style={styles.equalizerContainer}>
            <AnimatedEqualizerBar delay={0} />
            <AnimatedEqualizerBar delay={100} />
            <AnimatedEqualizerBar delay={200} />
          </View>
        )}
        <TouchableOpacity style={styles.playButton}>
          <AnimatedPlayIcon isCurrentlyPlaying={isCurrentlyPlaying} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderArtistCard = (artist: any) => (
    <TouchableOpacity
      key={artist.artist_id}
      style={styles.artistCard}
      onPress={() => router.push(`/artists/${artist.artist_id}`)}
      activeOpacity={0.7}
    >
      <Image source={{ uri: artist.image_url }} style={styles.artistImage} />
      <View style={styles.artistInfo}>
        <Text style={styles.artistName} numberOfLines={1}>
          {artist.name}
        </Text>
        <Text style={styles.artistBio} numberOfLines={2}>
          {artist.bio}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#b3b3b3" />
    </TouchableOpacity>
  );

  const renderAlbumCard = (album: any) => (
    <TouchableOpacity
      key={album.album_id}
      style={styles.albumCard}
      onPress={() => router.push(`/albums/${album.album_id}`)}
      activeOpacity={0.7}
    >
      <Image source={{ uri: album.artist_image || album.image_url }} style={styles.albumImage} />
      <View style={styles.albumInfo}>
        <Text style={styles.albumTitle} numberOfLines={1}>
          {album.title}
        </Text>
        <Text style={styles.albumArtist} numberOfLines={1}>
          {album.artist_name}
        </Text>
        <Text style={styles.albumDate} numberOfLines={1}>
          {new Date(album.release_date).getFullYear()}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#b3b3b3" />
    </TouchableOpacity>
  );

  const renderMessage = ({ item: msg }: { item: ChatMessage }) => {
    const isUser = msg.role === "user";

    return (
      <View
        style={[
          styles.messageContainer,
          isUser ? styles.userMessageContainer : styles.aiMessageContainer,
        ]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Ionicons name="chatbubbles" size={20} color="#fff" />
          </View>
        )}

        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.aiBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isUser ? styles.userText : styles.aiText,
            ]}
          >
            {msg.content}
          </Text>

          {/* Render songs if any */}
          {!isUser && msg.songs && msg.songs.length > 0 && (
            <View style={styles.resultsContainer}>
              <View style={styles.resultsTitleContainer}>
                <Ionicons name="musical-notes" size={18} color="#1DB954" />
                <Text style={styles.resultsTitle}>Bài hát tìm được:</Text>
              </View>
              {msg.songs.map((song) => renderSongCard(song, msg.songs || []))}
            </View>
          )}

          {/* Render albums if any */}
          {!isUser && msg.albums && msg.albums.length > 0 && (
            <View style={styles.resultsContainer}>
              <View style={styles.resultsTitleContainer}>
                <Ionicons name="disc" size={18} color="#1DB954" />
                <Text style={styles.resultsTitle}>Albums:</Text>
              </View>
              {msg.albums.map((album) => renderAlbumCard(album))}
            </View>
          )}

          {/* Render artists if any */}
          {!isUser && msg.artists && msg.artists.length > 0 && (
            <View style={styles.resultsContainer}>
              <View style={styles.resultsTitleContainer}>
                <Ionicons name="mic" size={18} color="#1DB954" />
                <Text style={styles.resultsTitle}>Nghệ sĩ:</Text>
              </View>
              {msg.artists.map((artist) => renderArtistCard(artist))}
            </View>
          )}
        </View>

        {isUser && (
          <View style={styles.userAvatar}>
            <Ionicons name="person" size={20} color="#fff" />
          </View>
        )}
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <LinearGradient
        colors={["#1DB954", "#1ed760"]}
        style={styles.emptyIconContainer}
      >
        <Ionicons name="chatbubbles" size={50} color="#fff" />
      </LinearGradient>
      <Text style={styles.emptyTitle}>Xin chào! 👋</Text>
      <Text style={styles.emptySubtitle}>
        Tôi là trợ lý AI của SPTunes.{"\n"}Tôi có thể giúp bạn:
      </Text>
      {suggestions.length > 0 && (
        <View style={styles.emptySuggestionsContainer}>
          <Text style={styles.emptySuggestionsTitle}>Gợi ý nhanh:</Text>
          <View style={styles.emptySuggestionsGrid}>
            {suggestions.slice(0, 6).map((suggestion, index) => (
              <TouchableOpacity
                key={index}
                style={styles.emptySuggestionChip}
                onPress={() => handleSuggestionPress(suggestion)}
                disabled={isLoading}
                activeOpacity={0.7}
              >
                <Text style={styles.emptySuggestionText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <LinearGradient
        colors={["#1DB954", "#1ed760"]}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Ionicons
            name="chatbubbles"
            size={24}
            color="#fff"
            style={styles.headerIcon}
          />
          <Text style={styles.headerTitle}>AI Music Assistant</Text>
        </View>
        <TouchableOpacity 
          style={styles.headerRight}
          onPress={() => {
            startNewChat();
            loadSuggestions();
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        ListEmptyComponent={renderEmptyState}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: true })
        }
      />

      {/* Loading indicator */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#1DB954" />
          <Text style={styles.loadingText}>Đang suy nghĩ...</Text>
        </View>
      )}

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsScrollContent}
          >
            {suggestions.map((suggestion, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionChip}
                onPress={() => handleSuggestionPress(suggestion)}
                disabled={isLoading}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Nhắn tin cho AI..."
          placeholderTextColor="#666"
          value={inputMessage}
          onChangeText={setInputMessage}
          onSubmitEditing={handleSend}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!inputMessage.trim() || isLoading) && styles.sendButtonDisabled,
          ]}
          onPress={handleSend}
          disabled={!inputMessage.trim() || isLoading}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={
              inputMessage.trim() && !isLoading
                ? ["#1DB954", "#1ed760"]
                : ["#333", "#333"]
            }
            style={styles.sendButtonGradient}
          >
            <Ionicons name="send" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B1120",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 10,
  },
  headerIcon: {
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  headerRight: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(29, 185, 84, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  messagesList: {
    paddingHorizontal: 15,
    paddingVertical: 20,
  },
  messageContainer: {
    flexDirection: "row",
    marginBottom: 20,
    alignItems: "flex-end",
  },
  userMessageContainer: {
    justifyContent: "flex-end",
  },
  aiMessageContainer: {
    justifyContent: "flex-start",
  },
  aiAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#1DB954",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    elevation: 3,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(29, 185, 84, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
    borderWidth: 2,
    borderColor: "#1DB954",
  },
  messageBubble: {
    maxWidth: "80%",
    borderRadius: 24,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  userBubble: {
    backgroundColor: "#1DB954",
    borderBottomRightRadius: 8,
  },
  aiBubble: {
    backgroundColor: "#1E2436",
    borderBottomLeftRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.1)",
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  userText: {
    color: "#fff",
  },
  aiText: {
    color: "#e0e0e0",
  },
  resultsContainer: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  resultsTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1DB954",
  },
  songCard: {
    flexDirection: "row",
    backgroundColor: "#1A2030",
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.15)",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  songImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  songInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  songTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 12,
    color: "#b3b3b3",
    marginBottom: 2,
  },
  songAlbum: {
    fontSize: 11,
    color: "#808080",
  },
  playButton: {
    padding: 5,
  },
  songCardPlaying: {
    borderColor: "#1DB954",
    borderWidth: 2,
    backgroundColor: "rgba(29, 185, 84, 0.1)",
  },
  songTitlePlaying: {
    color: "#1DB954",
  },
  equalizerContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: 20,
    marginRight: 8,
  },
  artistCard: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    alignItems: "center",
  },
  artistImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  artistInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  artistName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  artistBio: {
    fontSize: 12,
    color: "#b3b3b3",
  },
  albumCard: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    alignItems: "center",
  },
  albumImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  albumInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  albumTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  albumArtist: {
    fontSize: 12,
    color: "#b3b3b3",
    marginBottom: 2,
  },
  albumDate: {
    fontSize: 11,
    color: "#808080",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    elevation: 8,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  emptyTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#b3b3b3",
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  loadingText: {
    fontSize: 13,
    color: "#b3b3b3",
    marginLeft: 8,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 16,
    backgroundColor: "#0D1421",
    borderTopWidth: 1,
    borderTopColor: "rgba(29, 185, 84, 0.1)",
  },
  input: {
    flex: 1,
    backgroundColor: "#1E2436",
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingVertical: 14,
    fontSize: 15,
    color: "#fff",
    maxHeight: 100,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.2)",
  },
  sendButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonGradient: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionsContainer: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: "#0D1421",
    borderTopWidth: 1,
    borderTopColor: "rgba(29, 185, 84, 0.1)",
  },
  suggestionsScrollContent: {
    paddingRight: 20,
    gap: 10,
  },
  suggestionChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#1E2436",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.3)",
    marginRight: 8,
  },
  suggestionText: {
    fontSize: 14,
    color: "#e0e0e0",
    fontWeight: "500",
  },
  emptySuggestionsContainer: {
    width: "100%",
    marginTop: 20,
    paddingHorizontal: 10,
  },
  emptySuggestionsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1DB954",
    marginBottom: 12,
    textAlign: "center",
  },
  emptySuggestionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  emptySuggestionChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#1E2436",
    borderWidth: 1,
    borderColor: "rgba(29, 185, 84, 0.4)",
    margin: 4,
  },
  emptySuggestionText: {
    fontSize: 13,
    color: "#e0e0e0",
    fontWeight: "500",
  },
});

