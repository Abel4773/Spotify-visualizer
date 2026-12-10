import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

// Remove StrictMode completely to prevent double mounting in development
// StrictMode causes components to mount twice, which creates multiple Spotify players
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
    <App />
  </BrowserRouter>
);