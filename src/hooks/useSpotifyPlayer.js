// hooks/useSpotifyPlayer.js
import { useState, useRef, useEffect, useCallback } from 'react';

export function useSpotifyPlayer(token) {
  const [player, setPlayer] = useState(null);
  const [deviceId, setDeviceId] = useState(null);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [error, setError] = useState(null);
  
  const playerInitialized = useRef(false);

  // Initialize Spotify Player
  useEffect(() => {
    if (!token || playerInitialized.current) return;

    const initPlayer = () => {
      if (!window.Spotify) {
        window.onSpotifyWebPlaybackSDKReady = initPlayer;
        return;
      }

      console.log("Creating Spotify Player...");
      playerInitialized.current = true;

      try {
        const spotifyPlayer = new window.Spotify.Player({
          name: "Audio Visualizer",
          getOAuthToken: cb => cb(token),
          volume: 0.8
        });

        spotifyPlayer.addListener("ready", ({ device_id }) => {
          console.log("Spotify Player ready:", device_id);
          setPlayer(spotifyPlayer);
          setDeviceId(device_id);
          setPlayerReady(true);
          setError(null);
        });

        spotifyPlayer.addListener("not_ready", ({ device_id }) => {
          console.log("Device went offline:", device_id);
          setPlayerReady(false);
          setDeviceId(null);
        });

        spotifyPlayer.addListener("player_state_changed", (state) => {
          if (!state) return;
          
          const track = state.track_window.current_track;
          const playing = !state.paused;
          
          console.log("Track:", track?.name, "Playing:", playing);
          setCurrentTrack(track);
          setIsPlaying(playing);
        });

        spotifyPlayer.addListener("authentication_error", ({ message }) => {
          console.error("Auth error:", message);
          setError("Authentication failed - try logging out and back in");
        });

        spotifyPlayer.addListener("account_error", ({ message }) => {
          console.error("Account error:", message);
          setError("Spotify Premium account required");
        });

        spotifyPlayer.addListener("playback_error", ({ message }) => {
          console.error("Playback error:", message);
          setError("Playback failed");
        });

        spotifyPlayer.addListener("initialization_error", ({ message }) => {
          console.error("Initialization error:", message);
          setError("Failed to initialize player");
        });

        spotifyPlayer.connect().then((success) => {
          if (success) {
            console.log("Successfully connected to Spotify");
          } else {
            console.error("Failed to connect to Spotify");
            setError("Failed to connect to Spotify");
          }
        });

      } catch (err) {
        console.error("Error creating Spotify Player:", err);
        setError("Failed to create Spotify Player");
        playerInitialized.current = false;
      }
    };

    initPlayer();

    return () => {
      if (player) {
        console.log("Disconnecting Spotify Player...");
        player.disconnect();
      }
    };
  }, [token]);

  // Transfer playback to this device
  const transferPlayback = useCallback(async () => {
    if (!deviceId || !token) {
      console.warn("Cannot transfer playback: missing device ID or token");
      return false;
    }

    try {
      console.log("Transferring playback to device:", deviceId);
      const response = await fetch("https://api.spotify.com/v1/me/player", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          device_ids: [deviceId],
          play: false,
        }),
      });

      if (response.ok) {
        console.log("Playback transferred successfully");
        setError(null);
        return true;
      } else {
        const errorText = await response.text();
        console.error("Transfer failed:", response.status, errorText);
        setError(`Transfer failed: ${response.status}`);
        return false;
      }
    } catch (error) {
      console.error("Transfer error:", error);
      setError("Transfer failed: Network error");
      return false;
    }
  }, [deviceId, token]);

  // Toggle playback (play/pause)
  const togglePlayback = useCallback(async () => {
    if (!player) {
      console.warn("No player available for playback control");
      return false;
    }
    
    try {
      await player.togglePlay();
      console.log("Toggled playback");
      setError(null);
      return true;
    } catch (error) {
      console.error("Toggle failed:", error);
      setError("Playback control failed");
      return false;
    }
  }, [player]);

  // Skip to next track
  const nextTrack = useCallback(async () => {
    if (!player) return false;
    
    try {
      await player.nextTrack();
      console.log("Skipped to next track");
      setError(null);
      return true;
    } catch (error) {
      console.error("Next track failed:", error);
      setError("Skip failed");
      return false;
    }
  }, [player]);

  // Skip to previous track
  const previousTrack = useCallback(async () => {
    if (!player) return false;
    
    try {
      await player.previousTrack();
      console.log("Skipped to previous track");
      setError(null);
      return true;
    } catch (error) {
      console.error("Previous track failed:", error);
      setError("Skip failed");
      return false;
    }
  }, [player]);

  // Set volume (0.0 - 1.0)
  const setVolume = useCallback(async (volume) => {
    if (!player) return false;
    
    try {
      await player.setVolume(volume);
      console.log("Volume set to:", volume);
      setError(null);
      return true;
    } catch (error) {
      console.error("Set volume failed:", error);
      setError("Volume control failed");
      return false;
    }
  }, [player]);

  // Get current playback state
  const getCurrentState = useCallback(async () => {
    if (!player) return null;
    
    try {
      const state = await player.getCurrentState();
      return state;
    } catch (error) {
      console.error("Get state failed:", error);
      return null;
    }
  }, [player]);

  // Reset initialization flag when token changes
  useEffect(() => {
    if (!token) {
      playerInitialized.current = false;
      setPlayer(null);
      setDeviceId(null);
      setCurrentTrack(null);
      setIsPlaying(false);
      setPlayerReady(false);
      setError(null);
    }
  }, [token]);

  return {
    // State
    player,
    deviceId,
    currentTrack,
    isPlaying,
    playerReady,
    error,
    
    // Actions
    transferPlayback,
    togglePlayback,
    nextTrack,
    previousTrack,
    setVolume,
    getCurrentState,
    
    // Computed
    canControl: playerReady && currentTrack,
    hasDevice: !!deviceId
  };
}