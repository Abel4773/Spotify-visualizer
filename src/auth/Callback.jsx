import React, { useEffect, useRef } from "react";

const CLIENT_ID = "e984f3cd8e94491fa06b475e99aad002";
const REDIRECT_URI = "http://127.0.0.1:5173/callback";
const TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token";

export default function Callback() {
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const code = new URLSearchParams(window.location.search).get("code");
    const error = new URLSearchParams(window.location.search).get("error");
    const codeVerifier = localStorage.getItem("pkce_code_verifier");

    if (error) {
      console.error("Authorization error:", error);
      alert(`Authorization failed: ${error}`);
      window.location.href = "/";
      return;
    }

    if (!code || !codeVerifier) {
      console.error("Missing code or PKCE verifier");
      alert("Missing code or PKCE verifier. Please log in again.");
      window.location.href = "/";
      return;
    }

    const exchangeToken = async () => {
      const body = new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: "authorization_code",
        code: code,
        redirect_uri: REDIRECT_URI,
        code_verifier: codeVerifier
      });

      try {
        console.log("Exchanging code for token...");
        const res = await fetch(TOKEN_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        });
        
        const data = await res.json();
        console.log("Token response:", data);

        if (data.access_token) {
          // Store tokens
          localStorage.setItem("spotify_token", data.access_token);
          if (data.refresh_token) {
            localStorage.setItem("spotify_refresh_token", data.refresh_token);
          }
          
          // Clear the used code verifier
          localStorage.removeItem("pkce_code_verifier");
          
          console.log("Token stored successfully, redirecting...");
          
          // CRITICAL FIX: Use window.location.href instead of navigate()
          // This forces a full page reload, ensuring App.jsx re-reads the token
          window.location.href = "/";
        } else {
          console.error("Failed to get access token:", data);
          alert(`Failed to get access token: ${data.error_description || data.error}`);
          window.location.href = "/";
        }
      } catch (e) {
        console.error("Token request failed", e);
        alert("Token request failed. Please try logging in again.");
        window.location.href = "/";
      }
    };

    exchangeToken();
  }, []);

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h2>🔄 Processing login...</h2>
      <p>Please wait while we authenticate you with Spotify.</p>
    </div>
  );
}