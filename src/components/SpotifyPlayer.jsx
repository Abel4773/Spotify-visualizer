import React, { useEffect, useRef } from "react";

function SpotifyPlayer({ token, onPlayerReady }) {
  const playerRef = useRef(null);
  const deviceIdRef = useRef(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    // Only initialize once and only if we have a token
    if (!token || initializedRef.current) {
      return;
    }

    console.log("🎵 Initializing Spotify Player (one time only)...");
    initializedRef.current = true;

    // Wait for Spotify SDK to be ready
    const initializePlayer = () => {
      if (!window.Spotify) {
        console.log("⏳ Waiting for Spotify SDK...");
        window.onSpotifyWebPlaybackSDKReady = initializePlayer;
        return;
      }

      console.log("🎛️ Creating Spotify Player...");

      try {
        const player = new window.Spotify.Player({
          name: "Audio Visualizer Player",
          getOAuthToken: (cb) => {
            console.log("🔑 Providing OAuth token");
            cb(token);
          },
          volume: 0.8
        });

        playerRef.current = player;

        // Set up all event listeners
        player.addListener("ready", ({ device_id }) => {
          console.log("✅ Spotify Player is ready! Device ID:", device_id);
          deviceIdRef.current = device_id;
          
          if (onPlayerReady) {
            onPlayerReady(player, device_id);
          }
        });

        player.addListener("not_ready", ({ device_id }) => {
          console.log("❌ Device went offline:", device_id);
          deviceIdRef.current = null;
        });

        player.addListener("initialization_error", ({ message }) => {
          console.error("❌ Player Initialization Error:", message);
        });

        player.addListener("authentication_error", ({ message }) => {
          console.error("❌ Player Authentication Error:", message);
          console.log("🔄 Try these solutions:");
          console.log("  1. Logout and login again");
          console.log("  2. Check if you have Spotify Premium");
          console.log("  3. Make sure your app is registered correctly");
        });

        player.addListener("account_error", ({ message }) => {
          console.error("❌ Account Error:", message);
          console.log("💳 Spotify Premium account is required for Web Playback SDK");
        });

        player.addListener("playback_error", ({ message }) => {
          console.error("❌ Playback Error:", message);
          if (message.includes("no list was loaded")) {
            console.log("💡 Start playing music on Spotify first, then transfer playback");
          }
        });

        // Connect the player
        console.log("🔗 Connecting to Spotify...");
        player.connect().then((success) => {
          if (success) {
            console.log("✅ Successfully connected to Spotify Web Playback SDK");
          } else {
            console.error("❌ Failed to connect to Spotify Web Playback SDK");
          }
        });

      } catch (error) {
        console.error("❌ Error creating Spotify Player:", error);
        initializedRef.current = false;
      }
    };

    // Start initialization
    initializePlayer();

    // Cleanup function
    return () => {
      if (playerRef.current) {
        console.log("🧹 Disconnecting Spotify Player...");
        playerRef.current.disconnect();
        playerRef.current = null;
        deviceIdRef.current = null;
      }
    };
  }, [token, onPlayerReady]);

  // Reset initialization flag when token changes (for re-login)
  useEffect(() => {
    if (!token) {
      initializedRef.current = false;
    }
  }, [token]);

  return null; // This component doesn't render anything
}

export default SpotifyPlayer;