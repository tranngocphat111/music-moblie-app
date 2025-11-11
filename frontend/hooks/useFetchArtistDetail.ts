import { API_URL } from "@/constants/Api";
import { Song, ApiAlbumInfo } from "@/types";
import axios from "axios";
import { useEffect, useState } from "react";

interface ArtistDetail {
  artist_id: number;
  name: string;
  bio?: string;
  image_url?: string;
  albums: ApiAlbumInfo[];
  songs: Song[];
}

export const useFetchArtistDetail = (
  artistId: string | string[] | undefined
) => {
  const [artist, setArtist] = useState<ArtistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchArtistDetail = async () => {
      if (!artistId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Fetch all songs to get artist's songs
        const songsResponse = await axios.get<Song[]>(`${API_URL}/songs`);
        const allSongs = songsResponse.data;

        // Fetch artist data from artists endpoint
        const artistResponse = await axios.get(
          `${API_URL}/artists/${artistId}`
        );
        const artistData = artistResponse.data;

        // Filter songs by artist
        const artistSongs = allSongs.filter(
          (song) => song.artist.artist_id === Number(artistId)
        );

        // Use albums from artistData (from API) which includes description
        const albums = artistData.albums || [];

        const artistDetail: ArtistDetail = {
          artist_id: artistData.artist_id,
          name: artistData.name,
          bio: artistData.bio,
          image_url: artistData.image_url || artistSongs[0]?.image_url,
          albums: albums,
          songs: artistSongs,
        };

        setArtist(artistDetail);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "An error occurred while fetching artist details"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchArtistDetail();
  }, [artistId]);

  return {
    artist,
    loading,
    error,
  };
};
