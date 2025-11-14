import React from "react";
import {
  View,
  Text,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface SongsSectionHeaderProps {
  songCount: number;
}

const SongsSectionHeader: React.FC<SongsSectionHeaderProps> = ({ songCount }) => {
  return (
    <View style={styles.songsSectionHeader}>
      <Text style={styles.songsSectionTitle}>Songs</Text>
      <Text style={styles.songsSectionCount}>{songCount}</Text>
    </View>
  );
};

interface EmptySongsListProps {}

export const EmptySongsList: React.FC<EmptySongsListProps> = () => {
  return (
    <View style={styles.emptyListContainer}>
      <Ionicons name="musical-note-outline" size={60} color="#444" />
      <Text style={styles.emptyListText}>No songs in this playlist</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  songsSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  songsSectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  songsSectionCount: {
    fontSize: 16,
    color: "#888",
    fontWeight: "600",
  },
  emptyListContainer: {
    alignItems: "center",
    paddingTop: 40,
  },
  emptyListText: {
    fontSize: 16,
    color: "#888",
    marginTop: 12,
  },
});

export default SongsSectionHeader;
