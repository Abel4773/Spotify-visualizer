import React from 'react';

function SpotifyControlPanel({ 
  playerReady,
  deviceId,
  currentTrack,
  isPlaying,
  error,
  onTransferPlayback,
  onTogglePlayback,
  onNextTrack,
  onPreviousTrack,
  connected = true
}) {
  // XP Button style
  const xpButtonStyle = {
    background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
    color: 'black',
    border: '1px solid #003C74',
    padding: '8px 12px',
    borderRadius: '0px',
    cursor: 'pointer',
    fontSize: '11px',
    fontFamily: 'Tahoma, sans-serif',
    fontWeight: 'bold',
    boxShadow: '1px 1px 0px rgba(255,255,255,0.8) inset, -1px -1px 0px rgba(0,0,0,0.2) inset',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px'
  };

  const xpButtonHover = {
    background: 'linear-gradient(to bottom, #F5F3E8 0%, #E0DDD0 100%)'
  };

  const xpButtonActive = {
    background: 'linear-gradient(to bottom, #D0CDC0 0%, #C0BDB0 100%)',
    boxShadow: '1px 1px 0px rgba(0,0,0,0.2) inset'
  };

  return (
    <div style={{ marginBottom: "20px" }}>
      {/* XP GroupBox */}
      <div style={{
        background: '#ECE9D8',
        border: '1px solid #ACA899',
        borderRadius: '4px',
        padding: '0'
      }}>
        <div style={{
          padding: '6px 10px',
          borderBottom: '1px solid #ACA899',
          background: 'linear-gradient(to bottom, #F1EFE2 0%, #D8D3C5 100%)',
          fontSize: '11px',
          fontFamily: 'Tahoma, sans-serif',
          fontWeight: 'bold',
          color: '#003C74'
        }}>
          Spotify Playback
        </div>

        <div style={{ padding: '12px' }}>
          {/* Error Display */}
          {error && (
            <div style={{
              color: '#CC0000',
              fontSize: '11px',
              fontFamily: 'Tahoma, sans-serif',
              marginBottom: '12px',
              padding: '8px',
              background: '#FFE6E6',
              border: '1px solid #CC0000',
              borderRadius: '0px'
            }}>
              {error}
            </div>
          )}
          
          {!connected ? (
            <p style={{
              color: "#666",
              margin: "0 0 12px 0",
              fontSize: '11px',
              fontFamily: 'Tahoma, sans-serif'
            }}>
              Not signed in to Spotify. The visuals follow your microphone; use Back to sign in for playback control.
            </p>
          ) : !deviceId ? (
            <p style={{ 
              color: "#666", 
              margin: "0 0 12px 0",
              fontSize: '11px',
              fontFamily: 'Tahoma, sans-serif'
            }}>
              Initializing player...
            </p>
          ) : (
            <div style={{ marginBottom: "12px" }}>
              <p style={{ 
                color: "#006600", 
                marginBottom: "12px",
                fontSize: '11px',
                fontFamily: 'Tahoma, sans-serif',
                fontWeight: 'bold'
              }}>
                ✓ Player ready!
              </p>
              
              {/* Transfer Playback Button */}
              <button 
                onClick={onTransferPlayback}
                style={{
                  ...xpButtonStyle,
                  width: '100%',
                  marginBottom: '12px',
                  background: 'linear-gradient(to bottom, #9CFF9C 0%, #6FDD6F 100%)'
                }}
              >
                🔄 Transfer Playback Here
              </button>
              
              {/* Playback Controls */}
              {currentTrack && (
                <div style={{
                  display: 'flex',
                  gap: '6px',
                  marginBottom: '12px',
                  justifyContent: 'center'
                }}>
                  {/* Previous Button */}
                  <button 
                    onClick={onPreviousTrack}
                    style={{
                      ...xpButtonStyle,
                      flex: '0 0 auto',
                      padding: '10px 16px',
                      fontSize: '14px'
                    }}
                    title="Previous Track"
                  >
                    ⏮️
                  </button>
                  
                  {/* Play/Pause Button */}
                  <button 
                    onClick={onTogglePlayback}
                    disabled={!currentTrack}
                    style={{
                      ...xpButtonStyle,
                      flex: '1',
                      padding: '10px 20px',
                      fontSize: '14px',
                      background: isPlaying 
                        ? 'linear-gradient(to bottom, #FFD700 0%, #FFA500 100%)'
                        : 'linear-gradient(to bottom, #6FC8FF 0%, #3D94D9 100%)',
                      opacity: currentTrack ? 1 : 0.5,
                      cursor: currentTrack ? 'pointer' : 'not-allowed'
                    }}
                    title={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? '⏸️' : '▶️'}
                  </button>

                  {/* Next Button */}
                  <button 
                    onClick={onNextTrack}
                    style={{
                      ...xpButtonStyle,
                      flex: '0 0 auto',
                      padding: '10px 16px',
                      fontSize: '14px'
                    }}
                    title="Next Track"
                  >
                    ⏭️
                  </button>
                </div>
              )}
            </div>
          )}
          
          {/* Current Track Display */}
          {currentTrack && (
            <div style={{ 
              padding: "10px", 
              background: "#E8E4D8", 
              border: '2px groove #ACA899',
              borderRadius: "0px"
            }}>
              <p style={{ 
                margin: "0 0 4px 0", 
                fontSize: "11px", 
                fontFamily: 'Tahoma, sans-serif',
                fontWeight: "bold",
                color: '#000'
              }}>
                {currentTrack.name}
              </p>
              <p style={{ 
                margin: "0", 
                fontSize: "10px", 
                fontFamily: 'Tahoma, sans-serif',
                color: '#555'
              }}>
                by {currentTrack.artists.map(a => a.name).join(", ")}
              </p>
              {currentTrack.album && (
                <p style={{ 
                  margin: "4px 0 0 0", 
                  fontSize: "10px", 
                  fontFamily: 'Tahoma, sans-serif',
                  color: '#777'
                }}>
                  Album: {currentTrack.album.name}
                </p>
              )}
            </div>
          )}

          {/* Instructions */}
          {deviceId && !currentTrack && (
            <div style={{ 
              padding: "10px", 
              background: "#FFFFCC", 
              border: '1px solid #E6E6AA',
              borderRadius: "0px"
            }}>
              <p style={{ 
                margin: 0, 
                fontSize: "11px",
                fontFamily: 'Tahoma, sans-serif',
                color: '#333'
              }}>
                💡 Start playing music on Spotify, then click "Transfer Playback"
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SpotifyControlPanel;