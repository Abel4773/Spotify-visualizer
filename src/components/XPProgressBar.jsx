import React, { useEffect, useState } from 'react';

function XPProgressBar({ player, currentTrack, isPlaying }) {
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!player || !currentTrack) {
      setPosition(0);
      setDuration(0);
      return;
    }

    setDuration(currentTrack.duration_ms);

    const interval = setInterval(async () => {
      if (player && isPlaying) {
        try {
          const state = await player.getCurrentState();
          if (state) {
            setPosition(state.position);
            setDuration(state.duration);
          }
        } catch (err) {
          console.error('Failed to get playback state:', err);
        }
      }
    }, 100);

    return () => clearInterval(interval);
  }, [player, currentTrack, isPlaying]);

  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (position / duration) * 100 : 0;

  return (
    <div style={{
      padding: '8px',
      background: '#ECE9D8',
      border: '1px solid #003C74',
      borderRadius: '0px'
    }}>
      {currentTrack && (
        <div style={{
          marginBottom: '6px',
          fontSize: '11px',
          fontFamily: 'Tahoma, sans-serif',
          color: '#000'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '2px' }}>
            {currentTrack.name}
          </div>
          <div style={{ color: '#555' }}>
            {currentTrack.artists.map(a => a.name).join(', ')}
          </div>
        </div>
      )}

      <div style={{
        position: 'relative',
        height: '22px',
        background: 'white',
        border: '1px solid #7A96DF',
        boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          position: 'absolute',
          left: 0,
          top: 0,
          height: '100%',
          width: `${progressPercent}%`,
          background: 'linear-gradient(to bottom, #6FC8FF 0%, #3D94D9 50%, #1472C4 51%, #0A5FA7 100%)',
          transition: 'width 0.1s linear',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(255,255,255,0.3) 8px, rgba(255,255,255,0.3) 9px)'
          }} />
        </div>
      </div>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginTop: '4px',
        fontSize: '10px',
        fontFamily: 'Tahoma, sans-serif',
        color: '#000'
      }}>
        <span>{formatTime(position)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}

export default XPProgressBar;