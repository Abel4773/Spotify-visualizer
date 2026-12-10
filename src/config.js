// config.js - Centralized configuration
export const SPOTIFY_CONFIG = {
  CLIENT_ID: "e984f3cd8e94491fa06b475e99aad002", // Replace with your client ID
  // Follows wherever the app is served (dev: http://127.0.0.1:5173/callback, portfolio: /visualizer/callback).
  // Every origin used must be listed as a Redirect URI in the Spotify developer dashboard.
  REDIRECT_URI: `${window.location.origin}${import.meta.env.BASE_URL}callback`,
  AUTH_ENDPOINT: "https://accounts.spotify.com/authorize",
  TOKEN_ENDPOINT: "https://accounts.spotify.com/api/token",
  SCOPES: [
    "streaming",
    "user-read-email", 
    "user-read-private",
    "user-read-playback-state",
    "user-modify-playback-state"
  ]
};

export const AUDIO_CONFIG = {
  FFT_SIZE: 2048,
  SMOOTHING_TIME_CONSTANT: 0.8,
  MIN_DECIBELS: -90,
  MAX_DECIBELS: -10,
  SAMPLE_RATE: 44100,
  BEAT_COOLDOWN: 200, // ms between beats
  BEAT_THRESHOLD: 0.3,
  // Frequency band ranges (array indices for 2048 FFT at 44.1kHz)
  BASS_RANGE: { start: 0, end: 10 },      // 0-215 Hz
  MID_RANGE: { start: 10, end: 140 },     // 215-3010 Hz  
  TREBLE_RANGE: { start: 140, end: 255 }  // 3010-5483 Hz
};

export const VISUALIZATION_CONFIG = {
  TARGET_FPS: 60,
  CANVAS_SETTINGS: {
    MESH_WIDTH: 32,
    MESH_HEIGHT: 24,
    MAX_PIXEL_RATIO: 2
  },
  PRESET_BLEND_TIME: 1.0, // seconds
  AUTO_PRESET_CHANGE_PROBABILITY: 0.05 // 5% chance on beat
};