import React, { useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { useAudioAnalyzer } from "./hooks/useAudioAnalyzer";
import { useSpotifyPlayer } from "./hooks/useSpotifyPlayer";
import MainVisualizerView from "./components/MainVisualizerView";
import Login from "./auth/Login";
import Callback from "./auth/Callback";

function App() {
  const [token, setToken] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage 
        ? window.localStorage.getItem("spotify_token")
        : null;
    } catch {
      return null;
    }
  });

  // Microphone-only mode: the visuals without signing in to Spotify.
  const [micOnly, setMicOnly] = useState(false);

  // Audio analyzer hook
  const {
    micAnalyzer,
    micStatus,
    audioData,
    isAnalyzing,
    error: audioError,
    initializeAnalyzer,
    startAnalysis,
    stopAnalysis,
    toggleAnalysis,
    isReady: audioReady
  } = useAudioAnalyzer();

  // Spotify player hook
  const {
    player,
    deviceId,
    currentTrack,
    isPlaying,
    playerReady,
    error: spotifyError,
    transferPlayback,
    togglePlayback,
    nextTrack,
    previousTrack,
    canControl,
    hasDevice
  } = useSpotifyPlayer(token);

  // Listen for Spotify authentication errors and clear token
  useEffect(() => {
    if (spotifyError && spotifyError.includes("Authentication")) {
      console.log("Authentication error detected, clearing token");
      logout();
    }
  }, [spotifyError]);

  const logout = () => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem("spotify_token");
        window.localStorage.removeItem("spotify_refresh_token");
      }
    } catch {
      // Ignore localStorage errors
    }
    if (player) player.disconnect();
    setMicOnly(false);
    setToken(null); // This will trigger re-render to show login
  };

  const handleInitializeMicrophone = async () => {
    const success = await initializeAnalyzer();
    if (success) {
      startAnalysis();
    }
  };

  const handleToggleMicrophone = () => {
    toggleAnalysis();
  };

  return (
    <Routes>
      <Route
        path="/"
        element={
          token || micOnly ? (
            <MainVisualizerView
              // Audio data
              audioData={audioData}
              isAnalyzing={isAnalyzing}
              micAnalyzer={micAnalyzer}
              
              // Audio controls
              micStatus={micStatus}
              audioError={audioError}
              audioReady={audioReady}
              onInitializeMicrophone={handleInitializeMicrophone}
              onToggleMicrophone={handleToggleMicrophone}
              
              // Spotify data
              playerReady={playerReady}
              deviceId={deviceId}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              spotifyError={spotifyError}
              canControl={canControl}
              hasDevice={hasDevice}
              
              // Spotify controls
              onTransferPlayback={transferPlayback}
              onTogglePlayback={togglePlayback}
              onNextTrack={nextTrack}
              onPreviousTrack={previousTrack}
              onLogout={logout}
              spotifyConnected={!!token}

              player={player}
            />
          ) : (
            <Login onMicOnly={() => setMicOnly(true)} />
          )
        }
      />
      <Route path="/callback" element={<Callback />} />
    </Routes>
  );
}

export default App;