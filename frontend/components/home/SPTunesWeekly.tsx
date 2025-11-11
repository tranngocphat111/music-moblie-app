import { COLORS } from "@/constants/Colors";
import { useFetchArtists } from "@/hooks/useFetchArtists";
import { FlatList, Platform, StyleSheet, Text, View } from "react-native";
import { ArtistCard } from "./ArtistCard";
import SectionHeader from "./SectionHeader";

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 16,
    minHeight: 200,
    paddingVertical: 8,
  },
  loadingCard: {
    width: 160,
    height: 200,
    marginRight: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    opacity: 0.5,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  errorText: {
    color: COLORS.error,
    paddingHorizontal: 16,
    marginTop: 20,
    fontSize: 14,
  },
});

const SPTunesWeekly: React.FC = () => {
  const { artists, loading, error } = useFetchArtists();

  // Hàm render skeleton (loading)
  const renderLoading = () => (
    <FlatList
      data={Array(5).fill(0)}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(_, index) => index.toString()}
      renderItem={() => <View style={styles.loadingCard} />}
    />
  );

  // Hàm render khi có data
  const renderList = () => (
    <FlatList
      data={artists}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item) => item.artist_id.toString()}
      renderItem={({ item }): React.ReactElement => <ArtistCard item={item} />}
    />
  );

  // Hàm render khi có lỗi
  const renderError = () => (
    <Text style={styles.errorText}>Lỗi khi tải ca sĩ: {error}</Text>
  );

  return (
    <View style={styles.sectionContainer}>
      <SectionHeader title="Popular Artists" />
      {loading ? renderLoading() : error ? renderError() : renderList()}
    </View>
  );
};

export default SPTunesWeekly;
