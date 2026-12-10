import React from "react";
import { SPOTIFY_CONFIG } from "../config";

const { CLIENT_ID, REDIRECT_URI, AUTH_ENDPOINT, SCOPES } = SPOTIFY_CONFIG;

// PKCE helpers
function generateRandomString(length) {
  let text = "";
  const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

async function sha256(plain) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return window.crypto.subtle.digest("SHA-256", data);
}

function base64urlencode(a) {
  return btoa(String.fromCharCode(...new Uint8Array(a)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function pkceChallengeFromVerifier(verifier) {
  const hashed = await sha256(verifier);
  return base64urlencode(hashed);
}

const Login = ({ onMicOnly }) => {
  const handleLogin = async () => {
    // Clear any existing tokens first
    localStorage.removeItem("spotify_token");
    localStorage.removeItem("spotify_refresh_token");
    
    const codeVerifier = generateRandomString(64);
    localStorage.setItem("pkce_code_verifier", codeVerifier);

    const codeChallenge = await pkceChallengeFromVerifier(codeVerifier);

    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      response_type: "code",
      redirect_uri: REDIRECT_URI,
      code_challenge_method: "S256",
      code_challenge: codeChallenge,
      scope: SCOPES.join(" "),
      show_dialog: "true" // Force re-authorization to get fresh token
    });

    window.location = `${AUTH_ENDPOINT}?${params.toString()}`;
  };

  return (
    <div style={{ 
      textAlign: "center", 
      marginTop: "100px",
      padding: "40px",
      background: "rgba(0,0,0,0.9)",
      borderRadius: "20px",
      maxWidth: "500px",
      margin: "100px auto",
      color: "white"
    }}>
      <h1 style={{ color: "#1db954", marginBottom: "20px" }}>
        🎵 Spotify Audio Visualizer
      </h1>
      <p style={{ marginBottom: "30px", opacity: 0.8 }}>
        Real-time visuals that react to the music you play, picked up through your microphone or system audio
      </p>
      <button 
        onClick={handleLogin} 
        style={{ 
          fontSize: "1.2rem", 
          padding: "15px 30px",
          background: "#1db954",
          color: "white",
          border: "none",
          borderRadius: "25px",
          cursor: "pointer",
          fontWeight: "bold"
        }}
      >
        🎧 Login with Spotify
      </button>
      <div style={{ marginTop: "16px" }}>
        <button
          onClick={onMicOnly}
          style={{
            fontSize: "1rem",
            padding: "12px 24px",
            background: "transparent",
            color: "white",
            border: "2px solid rgba(255,255,255,0.6)",
            borderRadius: "25px",
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
          🎤 Try it with your microphone
        </button>
      </div>
      <div style={{ marginTop: "20px", fontSize: "12px", opacity: 0.6 }}>
        <p>No account needed for the microphone. Spotify playback control needs Premium and an approved account.</p>
      </div>
    </div>
  );
};

export default Login;