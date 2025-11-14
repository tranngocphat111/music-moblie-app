import type { Song } from "@/types";
import type { AVPlaybackStatus, AVPlaybackStatusSuccess } from "expo-av";
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { API_URL } from "@/constants/Api";
import AsyncStorage from "@react-native-async-storage/async-storage";

type RepeatMode = "off" | "all" | "one";

type AudioContextType = {
  currentSong: Song | null;
  currentIndex: number | null;
  isPlaying: boolean;
  playlist: Song[];
  queue: Song[];
  positionMillis: number;
  durationMillis: number;
  currentLyricIndex: number;
  isSeeking: boolean;
  repeatMode: RepeatMode;
  isShuffleOn: boolean;
  playSong: (song: Song, index: number, playlist?: Song[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  seekTo: (millis: number) => Promise<void>;
  stopPlayback: () => Promise<void>;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
  jumpToQueueItem: (index: number) => Promise<void>;
  sound: Audio.Sound | null;
};

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const useAudio = () => {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error("useAudio must be used within AudioProvider");
  return ctx;
};

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [queue, setQueue] = useState<Song[]>([]);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [currentLyricIndex, setCurrentLyricIndex] = useState(-1);
  const [isSeeking, setIsSeeking] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [isShuffleOn, setIsShuffleOn] = useState(false);
  const soundRef = useRef<Audio.Sound | null>(null);
  const originalPlaylistRef = useRef<Song[]>([]);
  
  // Refs to avoid closure issues in playback callback
  const repeatModeRef = useRef<RepeatMode>(repeatMode);
  const currentIndexRef = useRef<number | null>(currentIndex);
  const queueRef = useRef<Song[]>(queue);
  const playlistRef = useRef<Song[]>(playlist);
  const currentSongRef = useRef<Song | null>(currentSong);
  const isShuffleOnRef = useRef<boolean>(isShuffleOn);
  
  // Debounce timer for saving history
  const saveHistoryTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Lock to prevent multiple simultaneous playback attempts (FIX: Prevent audio overlap)
  const isLoadingRef = useRef<boolean>(false);

  // Update refs when state changes
  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  useEffect(() => {
    playlistRef.current = playlist;
  }, [playlist]);

  useEffect(() => {
    currentSongRef.current = currentSong;
  }, [currentSong]);

  useEffect(() => {
    isShuffleOnRef.current = isShuffleOn;
  }, [isShuffleOn]);

  useEffect(() => {
    return () => {
      // cleanup sound on unmount
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
      
      // cleanup pending history save timer
      if (saveHistoryTimerRef.current) {
        clearTimeout(saveHistoryTimerRef.current);
        saveHistoryTimerRef.current = null;
      }
    };
  }, []);

  // Update position and calculate lyric index
  useEffect(() => {
    if (!soundRef.current || !isPlaying) return;

    const updateInterval = setInterval(async () => {
      try {
        const status = await soundRef.current?.getStatusAsync();
        if (!status || !status.isLoaded) return;

        const position = status.positionMillis;
        const duration = status.durationMillis || 0;

        setPositionMillis(position);
        setDurationMillis(duration);

        // Update lyric index
        if (currentSong?.lyric) {
          const newIndex = currentSong.lyric.findIndex((lyric, i) => {
            const nextLyric = currentSong.lyric[i + 1];
            const time = position / 1000; // Convert to seconds
            return lyric.time <= time && (!nextLyric || nextLyric.time > time);
          });
          if (newIndex !== -1) {
            setCurrentLyricIndex(newIndex);
          }
        }
      } catch (error) {
        console.error("Error updating position:", error);
      }
    }, 1000);

    return () => clearInterval(updateInterval);
  }, [isPlaying, currentSong]);

  const ensureAudioMode = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (e) {
      console.warn("Failed to set audio mode", e);
    }
  };

  const playSong = async (song: Song, index = 0, playlistParam?: Song[]) => {
    try {
      // 🔒 LOCK: Prevent spam clicking - if already loading, ignore this request
      if (isLoadingRef.current) {
        console.log("⚠️ Already loading a song, ignoring spam click");
        return;
      }
      
      await ensureAudioMode();

      // If same song is playing, just update the metadata
      if (currentSong?.song_id === song.song_id && isPlaying) {
        setCurrentSong(song);
        setCurrentIndex(index);
        if (playlistParam) {
          setPlaylist(playlistParam);
          // Create queue when playlist is provided
          createQueue(song, playlistParam);
        }
        return;
      }

      // 🔒 Set loading flag to prevent concurrent loads
      isLoadingRef.current = true;
      console.log("🔒 Loading song:", song.title);

      // Stop and unload previous song
      await stopPlayback();

      const { sound } = await Audio.Sound.createAsync(
        { uri: song.audio_url },
        { shouldPlay: true, progressUpdateIntervalMillis: 100 }
      );

      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (!status.isLoaded) return;

        const playbackStatus = status as AVPlaybackStatusSuccess;
        if (!status.isLoaded) return;

        if (playbackStatus.didJustFinish) {
          playNext();
          return;
        }

        if (!isSeeking) {
          setPositionMillis(playbackStatus.positionMillis);
          setDurationMillis(playbackStatus.durationMillis ?? 0);
          setIsPlaying(playbackStatus.isPlaying);

          // Update lyrics if available
          if (song.lyric) {
            const timeInSeconds = playbackStatus.positionMillis / 1000;
            const newIndex = song.lyric.findIndex((lyric, i) => {
              const nextLyric = song.lyric[i + 1];
              return (
                lyric.time <= timeInSeconds &&
                (!nextLyric || nextLyric.time > timeInSeconds)
              );
            });
            if (newIndex !== -1 && newIndex !== currentLyricIndex) {
              setCurrentLyricIndex(newIndex);
            }
          }
        }
      });

      setCurrentSong(song);
      setCurrentIndex(index);
      setIsPlaying(true);
      setPositionMillis(0);
      setCurrentLyricIndex(-1);
      
      // Save to listen history
      saveToHistory(song);
      
      if (playlistParam) {
        setPlaylist(playlistParam);
        // Create queue when new playlist is provided
        createQueue(song, playlistParam);
      }
      
      // 🔓 Unlock after successfully loading
      isLoadingRef.current = false;
      console.log("✅ Song loaded successfully");
    } catch (err) {
      console.error("playSong error", err);
      await stopPlayback();
      // 🔓 Unlock even on error
      isLoadingRef.current = false;
    }
  };

  // Helper function to save to listen history (with debounce)
  const saveToHistory = async (song: Song) => {
    // Clear any pending save
    if (saveHistoryTimerRef.current) {
      clearTimeout(saveHistoryTimerRef.current);
    }

    // Debounce: Wait 2 seconds before actually saving
    // This prevents multiple rapid saves when user switches songs quickly
    saveHistoryTimerRef.current = setTimeout(async () => {
      try {
        const userEmail = await AsyncStorage.getItem("userEmail");
        if (!userEmail) {
          console.log("⚠️ No user email found, skipping history save");
          return;
        }

        console.log("💾 Saving to history:", song.title, "for user:", userEmail);
        
        const response = await fetch(`${API_URL}/users/${encodeURIComponent(userEmail)}/history`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            song_id: song.song_id,
            title: song.title,
            artist: song.artist?.name || "Unknown Artist",
            image_url: song.image_url || "",
            audio_url: song.audio_url || "",
            duration: song.duration || 0,
            lyric: song.lyric || [],
          }),
        });

        if (response.ok) {
          const result = await response.json();
          console.log("✅ History saved successfully, total items:", result.length);
        } else {
          const errorText = await response.text();
          console.error("❌ Failed to save history:", response.status, errorText);
        }
      } catch (error) {
        console.error("💥 Error saving to history:", error);
      }
    }, 2000); // 2 seconds debounce (increased from 1s to avoid conflicts)
  };

  // Helper function to create queue
  const createQueue = (currentSong: Song, sourcePlaylist: Song[]) => {
    let newQueue: Song[] = [];
    
    if (isShuffleOn) {
      // Shuffle mode: randomize but keep current song first, limit to 10 songs total
      const otherSongs = sourcePlaylist.filter(s => s.song_id !== currentSong.song_id);
      const shuffled = [...otherSongs].sort(() => Math.random() - 0.5);
      // Take only 9 more songs (1 current + 9 random = 10 total)
      newQueue = [currentSong, ...shuffled.slice(0, 9)];
    } else {
      // Normal mode: keep original order, limit to 10 songs
      const currentIdx = sourcePlaylist.findIndex(s => s.song_id === currentSong.song_id);
      if (currentIdx !== -1) {
        const remaining = sourcePlaylist.slice(currentIdx);
        const fromStart = sourcePlaylist.slice(0, currentIdx);
        const combined = [...remaining, ...fromStart];
        // Take only first 10 songs
        newQueue = combined.slice(0, 10);
      } else {
        newQueue = sourcePlaylist.slice(0, 10);
      }
    }
    
    setQueue(newQueue);
    // Update current index to 0 since current song is now first in queue
    setCurrentIndex(0);
  };

  const togglePlayPause = async () => {
    try {
      const snd = soundRef.current;
      if (!snd) return;
      const status = await snd.getStatusAsync();
      if ((status as any).isLoaded) {
        if ((status as any).isPlaying) {
          await snd.pauseAsync();
          setIsPlaying(false);
        } else {
          await snd.playAsync();
          setIsPlaying(true);
        }
      }
    } catch (err) {
      console.error("togglePlayPause error", err);
    }
  };

  const playNext = async () => {
    const currentIdx = currentIndexRef.current;
    const currentQueue = queueRef.current;
    const currentRepeatMode = repeatModeRef.current;
    const currentPlaylist = playlistRef.current;
    const song = currentSongRef.current;
    const shuffleOn = isShuffleOnRef.current;
    
    console.log("playNext called:", { 
      currentIdx, 
      queueLength: currentQueue.length, 
      repeatMode: currentRepeatMode,
      shuffleOn 
    });
    
    if (currentIdx == null || currentQueue.length === 0) {
      console.log("playNext: No queue or currentIndex");
      return;
    }
    
    // Repeat ONE - replay the same song indefinitely
    if (currentRepeatMode === "one") {
      if (song && soundRef.current) {
        console.log("Repeat ONE: Restarting song");
        // Seek to beginning instead of reloading
        await soundRef.current.setPositionAsync(0);
        setPositionMillis(0);
        setCurrentLyricIndex(-1);
      }
      return;
    }
    
    let nextIndex: number;
    
    if (shuffleOn) {
      // Shuffle ON: Pick random song from queue (excluding current song)
      const availableIndices = currentQueue
        .map((_, idx) => idx)
        .filter(idx => idx !== currentIdx);
      
      if (availableIndices.length > 0) {
        nextIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
        console.log(`Shuffle ON: Random next index ${nextIndex}`);
      } else {
        // Only one song in queue, go to first
        nextIndex = 0;
      }
    } else {
      // Shuffle OFF: Sequential play
      nextIndex = currentIdx + 1;
    }
    
    // Check if reached end of queue (only for sequential mode)
    if (!shuffleOn && nextIndex >= currentQueue.length) {
      if (currentRepeatMode === "all") {
        // Repeat ALL - go back to first song in queue
        console.log("Repeat ALL: Going back to first song");
        const firstSong = currentQueue[0];
        await loadAndPlaySong(firstSong, 0);
      } else {
        // Repeat OFF - create new random queue (10 songs) from playlist
        console.log("Repeat OFF: Creating new random queue");
        if (currentPlaylist.length > 0) {
          const shuffled = [...currentPlaylist].sort(() => Math.random() - 0.5);
          const newQueue = shuffled.slice(0, 10); // Only take 10 songs
          setQueue(newQueue);
          const newSong = newQueue[0];
          await loadAndPlaySong(newSong, 0);
        }
      }
    } else {
      // Play next song in queue
      console.log(`Playing next song at index ${nextIndex}`);
      const nextSong = currentQueue[nextIndex];
      await loadAndPlaySong(nextSong, nextIndex);
    }
  };

  // Helper function to load and play song without recreating queue
  const loadAndPlaySong = async (song: Song, index: number) => {
    try {
      // 🔒 LOCK: Prevent spam clicking during auto-play (next/previous)
      if (isLoadingRef.current) {
        console.log("⚠️ Already loading a song, skipping");
        return;
      }
      
      isLoadingRef.current = true;
      console.log("🔒 Loading next/prev song:", song.title);
      
      await ensureAudioMode();
      
      // Stop and unload previous song
      if (soundRef.current) {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: song.audio_url },
        { shouldPlay: true, progressUpdateIntervalMillis: 100 }
      );

      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (!status.isLoaded) return;

        const playbackStatus = status as AVPlaybackStatusSuccess;

        if (playbackStatus.didJustFinish) {
          console.log("Song finished, calling playNext");
          playNext();
          return;
        }

        if (!isSeeking) {
          setPositionMillis(playbackStatus.positionMillis);
          setDurationMillis(playbackStatus.durationMillis ?? 0);
          setIsPlaying(playbackStatus.isPlaying);

          // Update lyrics if available
          if (song.lyric) {
            const timeInSeconds = playbackStatus.positionMillis / 1000;
            const newIndex = song.lyric.findIndex((lyric, i) => {
              const nextLyric = song.lyric[i + 1];
              return (
                lyric.time <= timeInSeconds &&
                (!nextLyric || nextLyric.time > timeInSeconds)
              );
            });
            if (newIndex !== -1 && newIndex !== currentLyricIndex) {
              setCurrentLyricIndex(newIndex);
            }
          }
        }
      });

      setCurrentSong(song);
      setCurrentIndex(index);
      setIsPlaying(true);
      setPositionMillis(0);
      setCurrentLyricIndex(-1);
      
      // Save to history when song is loaded and playing
      saveToHistory(song);
      
      // 🔓 Unlock after successfully loading
      isLoadingRef.current = false;
      console.log("✅ Next/prev song loaded successfully");
    } catch (err) {
      console.error("loadAndPlaySong error", err);
      // 🔓 Unlock even on error
      isLoadingRef.current = false;
    }
  };

  const playPrevious = async () => {
    if (currentIndex == null || queue.length === 0) return;
    const prevIndex = currentIndex - 1;
    if (prevIndex < 0) return;
    const song = queue[prevIndex];
    await loadAndPlaySong(song, prevIndex);
  };

  const stopPlayback = async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
        setPositionMillis(0);
        setIsPlaying(false);
        setCurrentLyricIndex(-1);
      } catch (error) {
        console.error("Error stopping playback:", error);
      }
    }
    // Reset loading flag when stopping
    isLoadingRef.current = false;
  };

  const seekTo = async (millis: number) => {
    if (!soundRef.current) return;
    try {
      setIsSeeking(true);
      await soundRef.current.setPositionAsync(millis);
      setPositionMillis(millis);
      setIsSeeking(false);
    } catch (error) {
      console.error("Error seeking:", error);
      setIsSeeking(false);
    }
  };

  const toggleRepeat = () => {
    setRepeatMode((prev) => {
      if (prev === "off") return "all";
      if (prev === "all") return "one";
      return "off";
    });
  };

  const toggleShuffle = () => {
    // Toggle shuffle mode - does NOT recreate queue
    // Only affects how next song is selected from existing queue
    setIsShuffleOn((prev) => !prev);
  };

  const jumpToQueueItem = async (index: number) => {
    if (index < 0 || index >= queue.length) return;
    const song = queue[index];
    await loadAndPlaySong(song, index);
  };

  const value: AudioContextType = {
    currentSong,
    currentIndex,
    isPlaying,
    playlist,
    queue,
    positionMillis,
    durationMillis,
    currentLyricIndex,
    isSeeking,
    repeatMode,
    isShuffleOn,
    playSong,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    stopPlayback,
    toggleRepeat,
    toggleShuffle,
    jumpToQueueItem,
    sound: soundRef.current,
  };

  return (
    <AudioContext.Provider value={value}>{children}</AudioContext.Provider>
  );
};

export default AudioContext;
