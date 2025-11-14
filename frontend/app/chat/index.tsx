import { useAudio } from "@/contexts/AudioContext";
import { useChat, type ChatMessage } from "@/contexts/ChatContext";
import type { Song } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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

export default function ChatScreen() {
  const router = useRouter();
  const { messages, isLoading, sendMessage, getSuggestions, startNewChat } = useChat();
  const { playSong } = useAudio();
  const [inputMessage, setInputMessage] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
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

  const handlePlaySong = (song: Song, songs: Song[]) => {
    const index = songs.findIndex((s) => s.song_id === song.song_id);
    playSong(song, index >= 0 ? index : 0, songs);
  };

  const renderSongCard = (song: Song, allSongs: Song[]) => (
    <TouchableOpacity
      key={song.song_id}
      style={styles.songCard}
      onPress={() => handlePlaySong(song, allSongs)}
      activeOpacity={0.7}
    >
      <Image source={{ uri: song.image_url }} style={styles.songImage} />
      <View style={styles.songInfo}>
        <Text style={styles.songTitle} numberOfLines={1}>
          {song.title}
        </Text>
        <Text style={styles.songArtist} numberOfLines={1}>
          {song.artist?.name || "Unknown Artist"}
        </Text>
        <Text style={styles.songAlbum} numberOfLines={1}>
          {song.album?.title || ""}
        </Text>
      </View>
      <TouchableOpacity style={styles.playButton}>
        <Ionicons name="play-circle" size={40} color="#1DB954" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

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
            <Ionicons name="musical-notes" size={20} color="#1DB954" />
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
              <Text style={styles.resultsTitle}>🎵 Bài hát tìm được:</Text>
              {msg.songs.map((song) => renderSongCard(song, msg.songs || []))}
            </View>
          )}

          {/* Render albums if any */}
          {!isUser && msg.albums && msg.albums.length > 0 && (
            <View style={styles.resultsContainer}>
              <Text style={styles.resultsTitle}>💿 Albums:</Text>
              {msg.albums.map((album) => renderAlbumCard(album))}
            </View>
          )}

          {/* Render artists if any */}
          {!isUser && msg.artists && msg.artists.length > 0 && (
            <View style={styles.resultsContainer}>
              <Text style={styles.resultsTitle}>🎤 Nghệ sĩ:</Text>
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
        <Ionicons name="chatbubbles" size={60} color="#fff" />
      </LinearGradient>
      <Text style={styles.emptyTitle}>Xin chào! 👋</Text>
      <Text style={styles.emptySubtitle}>
        Tôi là trợ lý AI của SPTunes. Tôi có thể giúp bạn:
      </Text>
      <View style={styles.featuresContainer}>
        <View style={styles.featureItem}>
          <Ionicons name="search" size={24} color="#1DB954" />
          <Text style={styles.featureText}>Tìm kiếm bài hát</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="mic" size={24} color="#1DB954" />
          <Text style={styles.featureText}>Khám phá nghệ sĩ</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="musical-note" size={24} color="#1DB954" />
          <Text style={styles.featureText}>Gợi ý nhạc hay</Text>
        </View>
      </View>

      {suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <Text style={styles.suggestionsTitle}>Gợi ý cho bạn:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.suggestionsScroll}
          >
            {suggestions.map((suggestion, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionChip}
                onPress={() => handleSuggestionPress(suggestion)}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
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
            name="sparkles"
            size={24}
            color="#fff"
            style={styles.headerIcon}
          />
          <Text style={styles.headerTitle}>AI Music Assistant</Text>
        </View>
        <TouchableOpacity 
          style={styles.headerRight}
          onPress={startNewChat}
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
    backgroundColor: "#0a0e27",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1a1f3a",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    borderWidth: 2,
    borderColor: "#1DB954",
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1DB954",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  messageBubble: {
    maxWidth: "75%",
    borderRadius: 20,
    padding: 15,
  },
  userBubble: {
    backgroundColor: "#1DB954",
    borderBottomRightRadius: 5,
  },
  aiBubble: {
    backgroundColor: "#1a1f3a",
    borderBottomLeftRadius: 5,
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
  resultsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1DB954",
    marginBottom: 12,
  },
  songCard: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    alignItems: "center",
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
    paddingHorizontal: 30,
    paddingTop: 50,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 25,
  },
  emptyTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 10,
  },
  emptySubtitle: {
    fontSize: 16,
    color: "#b3b3b3",
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 24,
  },
  featuresContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginBottom: 30,
  },
  featureItem: {
    alignItems: "center",
    flex: 1,
  },
  featureText: {
    fontSize: 12,
    color: "#b3b3b3",
    marginTop: 8,
    textAlign: "center",
  },
  suggestionsContainer: {
    width: "100%",
    marginTop: 20,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 12,
  },
  suggestionsScroll: {
    flexGrow: 0,
  },
  suggestionChip: {
    backgroundColor: "#1a1f3a",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#1DB954",
  },
  suggestionText: {
    fontSize: 13,
    color: "#fff",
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
    paddingHorizontal: 15,
    paddingVertical: 12,
    paddingBottom: Platform.OS === "ios" ? 30 : 12,
    backgroundColor: "#121626",
    borderTopWidth: 1,
    borderTopColor: "#1a1f3a",
  },
  input: {
    flex: 1,
    backgroundColor: "#1a1f3a",
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 15,
    color: "#fff",
    maxHeight: 100,
    marginRight: 10,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: "hidden",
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
});

