import { router } from "expo-router";
import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Text,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import SmartSearchBar from "@/components/search/SmartSearchBar";
import SmartSearchResults from "@/components/search/SmartSearchResults";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import TabBar from "@/components/home/TabBar";
import { COLORS } from "@/constants/Colors";
import { useAudio } from "@/contexts/AudioContext";
import {
  searchWithAI,
  SmartSearchResponse,
} from "@/services/smartSearchService";

export default function SmartSearchScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<SmartSearchResponse | null>(
    null
  );
  const { playSong, currentSong } = useAudio();

  const handleSearch = async (query: string) => {
    setIsLoading(true);
    try {
      const result = await searchWithAI(query);
      setSearchResult(result);

      if (!result.success) {
        Alert.alert("Lỗi", result.error || "Không thể xử lý yêu cầu của bạn");
      }
    } catch (error) {
      Alert.alert("Lỗi", "Không thể kết nối đến server. Vui lòng thử lại sau.");
      console.error("Search error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResultPress = (result: any) => {
    if (result.song_id) {
      // Phát bài hát
      playSong(result, 0, searchResult?.data || [result]);
    } else if (result.artist_id) {
      // Chuyển đến trang nghệ sĩ
      router.push(`/artists/${result.artist_id}`);
    }
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tìm kiếm thông minh</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Search Bar */}
        <SmartSearchBar onSearch={handleSearch} isLoading={isLoading} />

        {/* Search Results */}
        {searchResult && (
          <SmartSearchResults
            responseText={searchResult.response_text}
            actionType={searchResult.action.type}
            results={searchResult.data || []}
            onResultPress={handleResultPress}
            isLoading={isLoading}
          />
        )}

        {/* Empty State */}
        {!searchResult && !isLoading && (
          <View style={styles.emptyState}>
            <Ionicons name="search" size={64} color={COLORS.secondaryText} />
            <Text style={styles.emptyTitle}>Tìm kiếm thông minh với AI</Text>
            <Text style={styles.emptyDescription}>
              Hỏi tôi bất cứ điều gì về âm nhạc!{"\n"}
              Ví dụ: "Nghe nhạc Sơn Tùng MTP" hoặc "Tìm nghệ sĩ Đen Vâu"
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Now Playing Bar */}
      {currentSong && <NowPlayingBar />}

      {/* Tab Bar */}
      <TabBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.secondaryBackground,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primaryText,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginTop: 16,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginTop: 8,
    textAlign: "center",
    lineHeight: 20,
  },
});
