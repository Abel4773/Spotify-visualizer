import React from 'react';
import XPAudioMeter from './XPAudioMeter';

function AudioControlPanel({
  micStatus,
  audioError,
  audioReady,
  isAnalyzing,
  audioData,
  onInitializeMicrophone,
  onToggleMicrophone
}) {
  return (
    <div style={{ marginBottom: "20px" }}>
      {/* XP GroupBox Header */}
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
          Audio Visualization
        </div>

        <div style={{ padding: '12px' }}>
          {/* Error Display */}
          {audioError && (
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
              {audioError}
            </div>
          )}

          {/* Status Display */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            marginBottom: '12px',
            fontSize: '11px',
            fontFamily: 'Tahoma, sans-serif'
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: micStatus === 'analyzing' ? '#4CAF50' : 
                              micStatus === 'initialized' ? '#2196F3' : '#999',
              marginRight: '6px',
              border: '1px solid #333'
            }} />
            <span style={{ color: '#000' }}>Microphone: {micStatus}</span>
          </div>

          {/* Microphone Controls */}
          {micStatus === 'uninitialized' ? (
            <button
              onClick={onInitializeMicrophone}
              style={{
                background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
                color: 'black',
                border: '1px solid #003C74',
                padding: '8px 16px',
                borderRadius: '0px',
                cursor: 'pointer',
                fontSize: '11px',
                fontFamily: 'Tahoma, sans-serif',
                fontWeight: 'bold',
                width: '100%',
                marginBottom: '12px',
                boxShadow: '1px 1px 0px rgba(255,255,255,0.8) inset, -1px -1px 0px rgba(0,0,0,0.2) inset'
              }}
            >
              Enable Audio Visualization
            </button>
          ) : (
            <button
              onClick={onToggleMicrophone}
              style={{
                background: micStatus === 'analyzing' 
                  ? 'linear-gradient(to bottom, #FF6B6B 0%, #CC5555 100%)'
                  : 'linear-gradient(to bottom, #9CFF9C 0%, #6FDD6F 100%)',
                color: 'black',
                border: '1px solid #003C74',
                padding: '8px 16px',
                borderRadius: '0px',
                cursor: 'pointer',
                fontSize: '11px',
                fontFamily: 'Tahoma, sans-serif',
                fontWeight: 'bold',
                width: '100%',
                marginBottom: '12px',
                boxShadow: '1px 1px 0px rgba(255,255,255,0.8) inset, -1px -1px 0px rgba(0,0,0,0.2) inset'
              }}
            >
              {micStatus === 'analyzing' ? '⏸ Stop Visualization' : '▶ Start Visualization'}
            </button>
          )}

          {/* Info about how it works */}
          <div style={{ 
            padding: "10px", 
            background: "#FFFFCC", 
            border: '1px solid #E6E6AA',
            borderRadius: "0px",
            fontSize: "11px",
            fontFamily: 'Tahoma, sans-serif',
            lineHeight: "1.4",
            marginBottom: "12px"
          }}>
            <div style={{ fontWeight: "bold", marginBottom: "6px", color: "#666600" }}>
              ℹ️ How it works:
            </div>
            <div style={{ color: '#333' }}>
              Microphone captures system audio (including Spotify) for real-time visualization. 
              Works with any audio source.
            </div>
          </div>

          {/* Real-time Audio Level Meters */}
          {audioData && isAnalyzing && (
            <div style={{ 
              padding: "12px", 
              background: "#E8E4D8", 
              border: '2px groove #ACA899',
              borderRadius: "0px"
            }}>
              <div style={{ 
                marginBottom: "10px", 
                fontSize: "11px", 
                fontFamily: 'Tahoma, sans-serif',
                fontWeight: "bold", 
                color: "#003C74"
              }}>
                Live Audio Levels
              </div>

              <XPAudioMeter 
                label="Bass" 
                value={audioData.bass || 0} 
                color="blue"
              />
              
              <XPAudioMeter 
                label="Mid" 
                value={audioData.mid || 0} 
                color="green"
              />
              
              <XPAudioMeter 
                label="Treble" 
                value={audioData.treble || 0} 
                color="orange"
              />
              
              <XPAudioMeter 
                label="Volume" 
                value={audioData.volume || 0} 
                color="red"
              />

              {/* Additional info */}
              {audioData.tempo && (
                <div style={{
                  marginTop: '10px',
                  paddingTop: '8px',
                  borderTop: '1px solid #ACA899',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '6px',
                  fontSize: '10px',
                  fontFamily: 'Tahoma, sans-serif',
                  color: '#333'
                }}>
                  <div><strong>Tempo:</strong> {audioData.tempo} BPM</div>
                  {audioData.energy && <div><strong>Energy:</strong> {Math.round(audioData.energy * 100)}%</div>}
                </div>
              )}

              {/* Beat indicator */}
              {audioData.isBeat && (
                <div style={{ 
                  marginTop: "10px", 
                  padding: "6px", 
                  background: 'linear-gradient(to bottom, #FF6B6B 0%, #CC5555 100%)', 
                  border: '1px solid #AA3333',
                  borderRadius: "0px", 
                  fontSize: "11px",
                  fontFamily: 'Tahoma, sans-serif',
                  textAlign: "center",
                  fontWeight: "bold",
                  color: 'white',
                  boxShadow: '1px 1px 0px rgba(255,255,255,0.3) inset'
                }}>
                  🔊 BEAT DETECTED!
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AudioControlPanel;