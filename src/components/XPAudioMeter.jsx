import React from 'react';

function XPAudioMeter({ label, value, color = 'green' }) {
  // Convert 0-1 value to percentage
  const percent = Math.round(value * 100);
  
  // Color schemes for different meter types
  const colorSchemes = {
    green: {
      gradient: 'linear-gradient(to bottom, #9CFF9C 0%, #4CD34C 50%, #2DB52D 51%, #1A991A 100%)',
      border: '#2D8B2D'
    },
    blue: {
      gradient: 'linear-gradient(to bottom, #6FC8FF 0%, #3D94D9 50%, #1472C4 51%, #0A5FA7 100%)',
      border: '#0A5FA7'
    },
    orange: {
      gradient: 'linear-gradient(to bottom, #FFD700 0%, #FFA500 50%, #FF8C00 51%, #FF6B00 100%)',
      border: '#CC6600'
    },
    red: {
      gradient: 'linear-gradient(to bottom, #FF6B6B 0%, #EE5555 50%, #DD3333 51%, #CC2222 100%)',
      border: '#AA1111'
    }
  };

  const scheme = colorSchemes[color] || colorSchemes.green;

  return (
    <div style={{
      marginBottom: '8px'
    }}>
      {/* Label */}
      <div style={{
        fontSize: '11px',
        fontFamily: 'Tahoma, sans-serif',
        color: '#000',
        marginBottom: '3px',
        display: 'flex',
        justifyContent: 'space-between'
      }}>
        <span style={{ fontWeight: 'bold' }}>{label}</span>
        <span style={{ color: '#555' }}>{percent}%</span>
      </div>

      {/* Meter container */}
      <div style={{
        position: 'relative',
        height: '16px',
        background: 'white',
        border: `1px solid ${scheme.border}`,
        boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.1)'
      }}>
        {/* Fill bar */}
        <div style={{
          position: 'absolute',
          left: 0,
          top: 0,
          height: '100%',
          width: `${percent}%`,
          background: scheme.gradient,
          transition: 'width 0.05s linear',
          overflow: 'hidden'
        }}>
          {/* Segmented pattern for XP look */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'repeating-linear-gradient(90deg, transparent, transparent 6px, rgba(255,255,255,0.4) 6px, rgba(255,255,255,0.4) 7px)'
          }} />
        </div>
      </div>
    </div>
  );
}

export default XPAudioMeter;