import React, { useState } from 'react';
import Visualizer3D from './Visualizer3D';
import AudioControlPanel from './AudioControlPanel';
import SpotifyControlPanel from './SpotifyControlPanel';
import XPProgressBar from './XPProgressBar';

function MainVisualizerView({
  // Audio data
  audioData,
  isAnalyzing,
  micAnalyzer,
  
  // Audio controls
  micStatus,
  audioError,
  audioReady,
  onInitializeMicrophone,
  onToggleMicrophone,
  
  // Spotify data
  playerReady,
  deviceId,
  currentTrack,
  isPlaying,
  spotifyError,
  canControl,
  hasDevice,
  player,
  
  // Spotify controls
  onTransferPlayback,
  onTogglePlayback,
  onNextTrack,
  onPreviousTrack,
  onLogout,
  spotifyConnected
}) {
  const [showControls, setShowControls] = useState(true);

  const debugInfo = `Player: ${!!playerReady} | Device: ${!!deviceId} | Track: ${!!currentTrack} | Spotify Playing: ${isPlaying} | Mic Analyzing: ${isAnalyzing} | Audio: ${!!audioData}`;

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh", overflow: "hidden" }}>
      {/* Butterchurn Visualizer - pass showControls prop */}
      <Visualizer3D 
        audioData={audioData} 
        isPlaying={isAnalyzing} 
        micAnalyzer={micAnalyzer}
        showOverlays={showControls}
      />

      {/* Control Panel Toggle Button - XP Style */}
      <button
        onClick={() => setShowControls(!showControls)}
        style={{
          position: "absolute",
          top: "10px",
          right: "10px",
          zIndex: 1001,
          background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
          color: "black",
          border: "1px solid #003C74",
          padding: "6px 12px",
          borderRadius: "0px",
          cursor: "pointer",
          fontSize: "11px",
          fontFamily: 'Tahoma, sans-serif',
          boxShadow: '1px 1px 0px rgba(255,255,255,0.8) inset, -1px -1px 0px rgba(0,0,0,0.2) inset'
        }}
      >
        {showControls ? 'Hide Controls' : 'Show Controls'}
      </button>

      {/* Main Control Panel - XP Window Style */}
      {showControls && (
        <div style={{
          position: "absolute",
          top: "20px",
          left: "20px",
          zIndex: 1000,
          background: "#ECE9D8",
          padding: "0px",
          borderRadius: "8px 8px 0px 0px",
          color: "black",
          maxWidth: "400px",
          border: "3px solid",
          borderColor: "#0054E3 #0054E3 #003C74 #003C74",
          boxShadow: "2px 2px 5px rgba(0,0,0,0.5)",
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
          fontFamily: 'Tahoma, sans-serif'
        }}>
          {/* XP Window Title Bar */}
          <div style={{
            background: 'linear-gradient(to bottom, #0997FF 0%, #0053EE 8%, #0050EE 40%, #06F 88%, #06F 93%, #005BFF 95%, #003DD7 96%)',
            padding: "4px 8px",
            borderRadius: "5px 5px 0 0",
            color: "white",
            fontSize: "11px",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "2px"
          }}>
            <span>Spotify Audio Visualizer</span>
            <div style={{ display: 'flex', gap: '2px' }}>
              <button style={{
                width: '16px',
                height: '14px',
                background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
                border: '1px solid #003C74',
                borderRadius: '0px',
                fontSize: '10px',
                cursor: 'pointer',
                padding: '0'
              }}>_</button>
              <button style={{
                width: '16px',
                height: '14px',
                background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
                border: '1px solid #003C74',
                borderRadius: '0px',
                fontSize: '8px',
                cursor: 'pointer',
                padding: '0'
              }}>□</button>
              <button 
                onClick={() => setShowControls(false)}
                style={{
                  width: '16px',
                  height: '14px',
                  background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
                  border: '1px solid #003C74',
                  borderRadius: '0px',
                  fontSize: '10px',
                  cursor: 'pointer',
                  padding: '0',
                  fontWeight: 'bold'
                }}
              >×</button>
            </div>
          </div>

          {/* Window Content */}
          <div style={{ padding: "15px" }}>
            {/* XP Progress Bar */}
            {currentTrack && (
              <div style={{ marginBottom: "15px" }}>
                <XPProgressBar 
                  player={player}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                />
              </div>
            )}
            
            {/* Spotify Control Panel */}
            <SpotifyControlPanel
              playerReady={playerReady}
              deviceId={deviceId}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              error={spotifyError}
              canControl={canControl}
              hasDevice={hasDevice}
              onTransferPlayback={onTransferPlayback}
              onTogglePlayback={onTogglePlayback}
              onNextTrack={onNextTrack}
              onPreviousTrack={onPreviousTrack}
              connected={spotifyConnected}
            />

            {/* Audio Control Panel */}
            <AudioControlPanel
              micStatus={micStatus}
              audioError={audioError}
              audioReady={audioReady}
              isAnalyzing={isAnalyzing}
              audioData={audioData}
              onInitializeMicrophone={onInitializeMicrophone}
              onToggleMicrophone={onToggleMicrophone}
            />
            
            {/* Logout Button - XP Style */}
            <button 
              onClick={onLogout}
              style={{
                background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
                color: "black",
                border: "1px solid #003C74",
                padding: "6px 16px",
                borderRadius: "0px",
                cursor: "pointer",
                fontSize: "11px",
                width: "100%",
                boxShadow: '1px 1px 0px rgba(255,255,255,0.8) inset, -1px -1px 0px rgba(0,0,0,0.2) inset'
              }}
            >
              {spotifyConnected ? 'Logout' : 'Back'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default MainVisualizerView;