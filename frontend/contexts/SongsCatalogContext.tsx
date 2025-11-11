import React, { createContext, useContext, useEffect, useState } from "react";
import { API_URL } from "@/constants/Api";
import type { Song } from "@/types";

interface SongsCatalogContextType {
  songsMap: Record<string, Song>;
  songs: Song[];
  isLoading: boolean;
  error: string | null;
}

const SongsCatalogContext = createContext<SongsCatalogContextType | undefined>(undefined);

export const useSongsCatalog = () => {
  const context = useContext(SongsCatalogContext);
  if (!context) {
    throw new Error("useSongsCatalog must be used within SongsCatalogProvider");
  }
  return context;
};

export const SongsCatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [songsMap, setSongsMap] = useState<Record<string, Song>>({});
  const [songs, setSongs] = useState<Song[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchSongsCatalog = async () => {
      try {
        setIsLoading(true);
        console.log("📚 Fetching songs catalog (ONE TIME ONLY)...");
        
        const response = await fetch(`${API_URL}/songs`);
        if (!response.ok) {
          throw new Error("Failed to fetch songs catalog");
        }
        
        const data: Song[] = await response.json();
        if (!isMounted) return;

        console.log("✅ Songs catalog loaded:", data.length, "songs");

        // Create map for quick lookup
        const map: Record<string, Song> = {};
        data.forEach((song) => {
          if (song && song.song_id != null) {
            map[String(song.song_id)] = song;
          }
        });

        setSongs(data);
        setSongsMap(map);
        console.log("✅ Songs map created with", Object.keys(map).length, "entries");
      } catch (err) {
        console.error("❌ Error loading songs catalog:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setIsLoading(false);
      }
    };

    fetchSongsCatalog();

    return () => {
      isMounted = false;
    };
  }, []); // Empty dependency array = fetch only once

  return (
    <SongsCatalogContext.Provider value={{ songsMap, songs, isLoading, error }}>
      {children}
    </SongsCatalogContext.Provider>
  );
};
