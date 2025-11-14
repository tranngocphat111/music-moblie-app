import { COLORS } from "@/constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";

const DISCOVER_SECTIONS = [
  {
    id: "featured",
    title: "🎵 Featured Playlists",
    description: "Curated collections handpicked by music experts",
    color: "#5174d3ff",
  },
  {
    id: "trending",
    title: "🔥 Trending Now",
    description: "What everyone's listening to right now",
    color: "#E61E32",
  },
  {
    id: "mood",
    title: "😌 Mood & Activities",
    description: "Music for every moment of your day",
    color: "#b9bb97ff",
  },
  {
    id: "genres",
    title: "🎸 Browse by Genre",
    description: "Explore all music genres from Pop to Classical",
    color: "#8D67AB",
  },
  {
    id: "decades",
    title: "📼 Decades",
    description: "Travel through time with hits from every era",
    color: "#C06C84",
  },
  {
    id: "artists",
    title: "⭐ Top Artists",
    description: "Discover the most popular artists worldwide",
    color: "#a27d1fff",
  },
];

const SearchScreen = () => {
  const handleSearchPress = () => {
    router.push("/(modals)/search");
  };

  return (
    <LinearGradient
      colors={[COLORS.background, "#0a0e27"]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Search</Text>
          </View>
          {/* Search Input */}
          <TouchableOpacity
            style={styles.searchContainer}
            onPress={handleSearchPress}
            activeOpacity={0.7}
          >
            <Ionicons name="search" size={22} color={COLORS.secondaryText} />
            <Text style={styles.searchPlaceholder}>
              What do you want to listen to?
            </Text>
          </TouchableOpacity>
          {/* Smart Search Button */}
          <TouchableOpacity
            style={styles.smartSearchButton}
            onPress={() => router.push("/search/smart-search")}
            activeOpacity={0.8}
          >
            <View style={styles.smartSearchContent}>
              <View style={styles.smartSearchLeft}>
                <Ionicons name="sparkles" size={24} color="#FFD700" />
                <View style={styles.smartSearchText}>
                  <Text style={styles.smartSearchTitle}>
                    🤖 Tìm kiếm thông minh với AI
                  </Text>
                  <Text style={styles.smartSearchSubtitle}>
                    Hỏi tôi bất cứ điều gì về âm nhạc
                  </Text>
                </View>
              </View>
              <Ionicons
                name="arrow-forward"
                size={20}
                color={COLORS.primaryText}
              />
            </View>
          </TouchableOpacity>

          {/* Discover Sections */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Discover</Text>
            {DISCOVER_SECTIONS.map((section) => (
              <TouchableOpacity
                key={section.id}
                style={styles.discoverCard}
                activeOpacity={0.8}
                onPress={handleSearchPress}
              >
                <View
                  style={[
                    styles.discoverIcon,
                    { backgroundColor: section.color },
                  ]}
                >
                  <Text style={styles.discoverEmoji}>
                    {section.title.split(" ")[0]}
                  </Text>
                </View>
                <View style={styles.discoverContent}>
                  <Text style={styles.discoverTitle}>
                    {section.title.substring(section.title.indexOf(" ") + 1)}
                  </Text>
                  <Text style={styles.discoverDescription}>
                    {section.description}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={COLORS.secondaryText}
                />
              </TouchableOpacity>
            ))}
          </View>
          {/* Info Section */}
          <View style={styles.infoSection}>
            <Ionicons
              name="information-circle"
              size={24}
              color={COLORS.accent}
            />
            <Text style={styles.infoText}>
              Tap the search bar above to start searching for songs, artists,
              albums, and playlists
            </Text>
          </View>
          {/* Spacing for TabBar and NowPlayingBar */}
          <View style={{ height: 140 }} />
        </ScrollView>

        {/* Now Playing Bar */}
        <NowPlayingBar />

        {/* Tab Bar */}
        <TabBar />
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: COLORS.primaryText,
    marginBottom: 8,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 24,
  },
  searchPlaceholder: {
    marginLeft: 12,
    fontSize: 16,
    color: COLORS.secondaryText,
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: COLORS.primaryText,
    marginBottom: 16,
  },
  discoverCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  discoverIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  discoverEmoji: {
    fontSize: 28,
  },
  discoverContent: {
    flex: 1,
  },
  discoverTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  smartSearchButton: {
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1.5,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  smartSearchContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  smartSearchLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  smartSearchText: {
    marginLeft: 12,
    flex: 1,
  },
  smartSearchTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  smartSearchSubtitle: {
    fontSize: 13,
    color: COLORS.secondaryText,
  },
  discoverDescription: {
    fontSize: 13,
    color: COLORS.secondaryText,
    lineHeight: 18,
  },
  infoSection: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(29, 185, 84, 0.1)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: COLORS.secondaryText,
    lineHeight: 20,
  },
});

export default SearchScreen;
