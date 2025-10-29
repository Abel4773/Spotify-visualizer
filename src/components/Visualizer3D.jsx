import React, { useEffect, useRef, useState } from "react";

function Visualizer3D({ audioData, isPlaying, micAnalyzer, showOverlays = true }) {
  const canvasRef = useRef(null);
  const visualizerRef = useRef(null);
  const frameRef = useRef();
  const presetIndexRef = useRef(0);
  const initializationRef = useRef(false);
  
  const [currentPreset, setCurrentPreset] = useState('');
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState(null);
  const [audioSource, setAudioSource] = useState('none');
  const [butterchurnAvailable, setButterchurnAvailable] = useState(false);
  const [debugInfo, setDebugInfo] = useState([]);
  const [needsUserInteraction, setNeedsUserInteraction] = useState(false);
  const [waitingForMicrophone, setWaitingForMicrophone] = useState(false);
  
  // Window state management
  const [windowStates, setWindowStates] = useState({
    debug: true,
    audioStatus: true,
    preset: true,
    controls: true
  });
  
  const [presets, setPresets] = useState({});
  const [presetKeys, setPresetKeys] = useState([]);
  
  const audioContextRef = useRef(null);

  const addDebug = (message, isError = false) => {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = isError ? "❌" : "✅";
    const fullMessage = `[${timestamp}] ${prefix} ${message}`;
    console.log(fullMessage);
    setDebugInfo(prev => [...prev.slice(-10), fullMessage]);
  };

  const toggleWindow = (windowName) => {
    setWindowStates(prev => ({
      ...prev,
      [windowName]: !prev[windowName]
    }));
  };

  // XP Window Component
  const XPWindow = ({ title, children, windowKey, style = {} }) => {
    const isMinimized = !windowStates[windowKey];
    
    return (
      <div style={{
        background: '#ECE9D8',
        border: '3px solid',
        borderColor: '#0054E3 #0054E3 #003C74 #003C74',
        borderRadius: '8px 8px 0px 0px',
        boxShadow: '2px 2px 5px rgba(0,0,0,0.5)',
        fontFamily: 'Tahoma, sans-serif',
        ...style
      }}>
        {/* Title Bar */}
        <div style={{
          background: 'linear-gradient(to bottom, #0997FF 0%, #0053EE 8%, #0050EE 40%, #06F 88%, #06F 93%, #005BFF 95%, #003DD7 96%)',
          padding: '4px 8px',
          borderRadius: isMinimized ? '5px 5px 5px 5px' : '5px 5px 0 0',
          color: 'white',
          fontSize: '11px',
          fontWeight: 'bold',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'move'
        }}>
          <span>{title}</span>
          <div style={{ display: 'flex', gap: '2px' }}>
            <button 
              onClick={() => toggleWindow(windowKey)}
              style={{
                width: '16px',
                height: '14px',
                background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
                border: '1px solid #003C74',
                borderRadius: '0px',
                fontSize: '10px',
                cursor: 'pointer',
                padding: '0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#000',
                fontWeight: 'bold'
              }}
            >_</button>
            <button style={{
              width: '16px',
              height: '14px',
              background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
              border: '1px solid #003C74',
              borderRadius: '0px',
              fontSize: '8px',
              cursor: 'pointer',
              padding: '0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#000',
              fontWeight: 'bold'
            }}>□</button>
            <button 
              onClick={() => toggleWindow(windowKey)}
              style={{
                width: '16px',
                height: '14px',
                background: 'linear-gradient(to bottom, #ECE9D8 0%, #D8D3C5 100%)',
                border: '1px solid #003C74',
                borderRadius: '0px',
                fontSize: '10px',
                cursor: 'pointer',
                padding: '0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#000',
                fontWeight: 'bold'
              }}
            >×</button>
          </div>
        </div>

        {/* Content - only show when not minimized */}
        {!isMinimized && (
          <div style={{
            padding: '10px',
            background: '#ECE9D8'
          }}>
            {children}
          </div>
        )}
      </div>
    );
  };

  // Step 1: Check if Butterchurn CDN scripts are loaded
  useEffect(() => {
    addDebug("Step 1: Starting Butterchurn availability check");
    
    let attempts = 0;
    const maxAttempts = 20;
    
    const checkButterchurn = () => {
      attempts++;
      addDebug(`Step 1: Attempt ${attempts}/${maxAttempts}`);
      
      if (window.butterchurn && window.butterchurnPresets) {
        addDebug(`Step 1: SUCCESS - Butterchurn found after ${attempts} attempts`);
        setButterchurnAvailable(true);
        
        try {
          const availablePresets = window.butterchurnPresets.getPresets();
          const keys = Object.keys(availablePresets);
          addDebug(`Step 1: Loaded ${keys.length} presets`);
          setPresets(availablePresets);
          setPresetKeys(keys);
        } catch (err) {
          addDebug(`Step 1: Failed to load presets - ${err.message}`, true);
          setError(`Failed to load presets: ${err.message}`);
        }
      } else {
        addDebug(`Step 1: Not available yet (butterchurn: ${!!window.butterchurn}, presets: ${!!window.butterchurnPresets})`);
        
        if (attempts < maxAttempts) {
          setTimeout(checkButterchurn, 200);
        } else {
          addDebug("Step 1: FAILED - Timeout waiting for Butterchurn", true);
          setError("Butterchurn failed to load. Check CDN scripts in index.html");
          setButterchurnAvailable(false);
        }
      }
    };

    checkButterchurn();
  }, []);

  // Step 2: Initialize Butterchurn ONLY when microphone is ready
  useEffect(() => {
    if (!butterchurnAvailable) {
      addDebug("Step 2: Waiting for Butterchurn availability");
      return;
    }
    
    if (!presetKeys.length) {
      addDebug("Step 2: Waiting for presets to load");
      return;
    }
    
    if (initializationRef.current) {
      addDebug("Step 2: Already initialized, skipping");
      return;
    }

    const micReady = micAnalyzer && 
                     typeof micAnalyzer.isReadyForRawAccess === 'function' && 
                     micAnalyzer.isReadyForRawAccess() &&
                     typeof micAnalyzer.getAudioContext === 'function' &&
                     typeof micAnalyzer.getRawAnalyserNode === 'function';

    if (!micReady) {
      addDebug("Step 2: Waiting for microphone to be enabled first");
      setWaitingForMicrophone(true);
      return;
    }

    addDebug("Step 2: Starting Butterchurn initialization with microphone audio");
    initializationRef.current = true;
    setWaitingForMicrophone(false);

    const initializeButterchurn = async () => {
      try {
        let canvasWaitAttempts = 0;
        while (!canvasRef.current && canvasWaitAttempts < 10) {
          addDebug(`Step 2: Waiting for canvas (${canvasWaitAttempts}/10)`);
          await new Promise(resolve => setTimeout(resolve, 100));
          canvasWaitAttempts++;
        }
        
        if (!canvasRef.current) {
          throw new Error("Canvas element not available after waiting");
        }
        
        addDebug("Step 2: Canvas ready");

        const butterchurn = window.butterchurn;
        
        addDebug("Step 2: Using microphone's audio context");
        const audioContext = micAnalyzer.getAudioContext();
        const audioNode = micAnalyzer.getRawAnalyserNode();
        
        audioContextRef.current = audioContext;
        setAudioSource('direct-microphone');
        addDebug(`Step 2: Audio context state: ${audioContext.state}`);

        if (audioContext.state === 'suspended') {
          addDebug("Step 2: Audio context suspended - needs user interaction");
          setNeedsUserInteraction(true);
          
          const resumeAudioContext = async () => {
            try {
              await audioContext.resume();
              addDebug(`Step 2: Audio context resumed! State: ${audioContext.state}`);
              setNeedsUserInteraction(false);
              
              if (visualizerRef.current) {
                visualizerRef.current.render();
              }
            } catch (err) {
              addDebug(`Step 2: Failed to resume: ${err.message}`, true);
            }
          };
          
          const interactionEvents = ['click', 'keydown', 'touchstart'];
          const handleInteraction = () => {
            resumeAudioContext();
            interactionEvents.forEach(event => {
              document.removeEventListener(event, handleInteraction);
            });
          };
          
          interactionEvents.forEach(event => {
            document.addEventListener(event, handleInteraction, { once: true });
          });
          
        } else {
          addDebug(`Step 2: Audio context ready with state: ${audioContext.state}`);
        }

        const width = window.innerWidth;
        const height = window.innerHeight;
        
        addDebug(`Step 2: Creating visualizer (${width}x${height})`);
        
        visualizerRef.current = butterchurn.createVisualizer(
          audioContext,
          canvasRef.current,
          {
            width,
            height,
            meshWidth: 32,
            meshHeight: 24,
            pixelRatio: Math.min(window.devicePixelRatio, 2)
          }
        );

        canvasRef.current.width = width;
        canvasRef.current.height = height;
        
        visualizerRef.current.connectAudio(audioNode);
        addDebug("Step 2: Microphone audio connected to Butterchurn (same audio context)");
        
        if (presetKeys.length > 0) {
          const firstPresetKey = presetKeys[0];
          const preset = presets[firstPresetKey];
          visualizerRef.current.loadPreset(preset, 0.0);
          setCurrentPreset(firstPresetKey);
          presetIndexRef.current = 0;
          addDebug(`Step 2: Loaded preset: ${firstPresetKey}`);
        }

        setIsInitialized(true);
        addDebug("Step 2: SUCCESS - Butterchurn fully initialized with microphone");

      } catch (err) {
        addDebug(`Step 2: FAILED - ${err.message}`, true);
        console.error("Full error:", err);
        setError(`Initialization failed: ${err.message}`);
        initializationRef.current = false;
      }
    };

    initializeButterchurn();

  }, [butterchurnAvailable, presetKeys.length, presets, micAnalyzer]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      
      if (visualizerRef.current) {
        visualizerRef.current = null;
      }
      
      initializationRef.current = false;
      setIsInitialized(false);
      addDebug("Cleanup complete");
    };
  }, []);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (visualizerRef.current && canvasRef.current) {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        canvasRef.current.width = width;
        canvasRef.current.height = height;
        canvasRef.current.style.width = '100%';
        canvasRef.current.style.height = '100%';
        
        visualizerRef.current.setRendererSize(width, height);
        addDebug(`Resized to ${width}x${height}`);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Animation loop
  useEffect(() => {
    if (!isInitialized || !visualizerRef.current) return;

    let frameCount = 0;
    let lastFrameTime = performance.now();
    
    const animate = () => {
      if (!visualizerRef.current || !isInitialized) {
        return;
      }
      
      const currentTime = performance.now();
      const deltaTime = currentTime - lastFrameTime;
      
      if (deltaTime < 16) {
        frameRef.current = requestAnimationFrame(animate);
        return;
      }
      
      try {
        visualizerRef.current.render();
        frameCount++;
        lastFrameTime = currentTime;
        
        if (frameCount === 1) {
          addDebug("Animation loop started successfully");
        }
        
      } catch (err) {
        addDebug(`Render error: ${err.message}`, true);
      }
      
      frameRef.current = requestAnimationFrame(animate);
    };

    addDebug("Starting animation loop");
    animate();

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [isInitialized]);

  // Preset switching functions
  const switchToRandomPreset = () => {
    if (!visualizerRef.current || presetKeys.length === 0) return;
    
    const randomIndex = Math.floor(Math.random() * presetKeys.length);
    const presetKey = presetKeys[randomIndex];
    const preset = presets[presetKey];
    
    visualizerRef.current.loadPreset(preset, 2.0);
    setCurrentPreset(presetKey);
    presetIndexRef.current = randomIndex;
    addDebug(`Random preset: ${presetKey}`);
  };

  const nextPreset = () => {
    if (!visualizerRef.current || presetKeys.length === 0) return;
    
    presetIndexRef.current = (presetIndexRef.current + 1) % presetKeys.length;
    const presetKey = presetKeys[presetIndexRef.current];
    const preset = presets[presetKey];
    
    visualizerRef.current.loadPreset(preset, 1.0);
    setCurrentPreset(presetKey);
    addDebug(`Next preset: ${presetKey}`);
  };

  const previousPreset = () => {
    if (!visualizerRef.current || presetKeys.length === 0) return;
    
    presetIndexRef.current = presetIndexRef.current === 0 
      ? presetKeys.length - 1 
      : presetIndexRef.current - 1;
    const presetKey = presetKeys[presetIndexRef.current];
    const preset = presets[presetKey];
    
    visualizerRef.current.loadPreset(preset, 1.0);
    setCurrentPreset(presetKey);
    addDebug(`Previous preset: ${presetKey}`);
  };

  const handleManualResume = async () => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      try {
        await audioContextRef.current.resume();
        addDebug("Audio context manually resumed via click");
        setNeedsUserInteraction(false);
      } catch (err) {
        addDebug(`Manual resume failed: ${err.message}`, true);
      }
    }
  };

  // Keyboard controls
  useEffect(() => {
    if (!isInitialized || presetKeys.length === 0) return;

    const handleKeyPress = (event) => {
      if (!['Space', 'ArrowRight', 'ArrowLeft', 'Backspace', 'KeyR', 'KeyH'].includes(event.code)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      
      switch (event.code) {
        case 'Space':
        case 'ArrowRight':
          nextPreset();
          break;
        case 'ArrowLeft':
        case 'Backspace':
          previousPreset();
          break;
        case 'KeyR':
        case 'KeyH':
          switchToRandomPreset();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyPress, true);
    window.addEventListener('keydown', handleKeyPress, true);
    
    if (canvasRef.current) {
      canvasRef.current.tabIndex = 0;
      canvasRef.current.addEventListener('keydown', handleKeyPress, true);
      canvasRef.current.focus();
    }

    return () => {
      document.removeEventListener('keydown', handleKeyPress, true);
      window.removeEventListener('keydown', handleKeyPress, true);
      if (canvasRef.current) {
        canvasRef.current.removeEventListener('keydown', handleKeyPress, true);
      }
    };
  }, [isInitialized, presetKeys.length]);

  if (!butterchurnAvailable) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000',
        color: '#fff',
        fontSize: '18px'
      }}>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <h2>Loading Butterchurn...</h2>
          <div style={{ marginTop: '20px', fontSize: '14px', opacity: 0.7 }}>
            {debugInfo.slice(-3).map((msg, i) => (
              <div key={i}>{msg}</div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000',
        color: '#fff',
        fontSize: '18px'
      }}>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <h2>Butterchurn Error</h2>
          <p>{error}</p>
          <div style={{ marginTop: '20px', fontSize: '12px', opacity: 0.7, maxWidth: '600px' }}>
            <h3>Debug Log:</h3>
            {debugInfo.map((msg, i) => (
              <div key={i} style={{ textAlign: 'left', fontFamily: 'monospace' }}>{msg}</div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const getAudioStatusColor = () => {
    if (audioSource === 'direct-microphone') return '#4CAF50';
    return '#999';
  };

  const getAudioStatusText = () => {
    if (audioSource === 'direct-microphone') return 'Direct Microphone';
    return 'No Audio';
  };

  return (
    <div style={{ 
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw', 
      height: '100vh',
      overflow: 'hidden',
      zIndex: 0
    }}>
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block'
        }}
      />
      
      {/* Waiting for microphone prompt */}
      {waitingForMicrophone && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.9)',
          zIndex: 1001
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #2196F3 0%, #21CBF3 100%)',
            color: 'white',
            padding: '40px 50px',
            borderRadius: '20px',
            textAlign: 'center',
            maxWidth: '500px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎤</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '15px' }}>
              Enable Microphone First
            </div>
            <div style={{ fontSize: '16px', opacity: 0.9, lineHeight: '1.5' }}>
              Butterchurn visualizer needs microphone access.<br/>
              Click "Enable Audio Visualization" in the control panel.
            </div>
          </div>
        </div>
      )}
      
      {/* User interaction prompt */}
      {needsUserInteraction && !waitingForMicrophone && (
        <div 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.8)',
            zIndex: 1001,
            cursor: 'pointer'
          }}
          onClick={handleManualResume}
        >
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '40px 50px',
            borderRadius: '20px',
            textAlign: 'center',
            maxWidth: '500px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎵</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '15px' }}>
              Click to Start Visualizer
            </div>
            <div style={{ fontSize: '16px', opacity: 0.9, lineHeight: '1.5' }}>
              Browser security requires user interaction<br/>
              to enable audio processing
            </div>
          </div>
        </div>
      )}
      
      {/* Debug Window - only show if showOverlays is true */}
      {isInitialized && !needsUserInteraction && !waitingForMicrophone && showOverlays && (
        <XPWindow
          title="Debug Log"
          windowKey="debug"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            width: '400px',
            maxHeight: '200px',
            zIndex: 100
          }}
        >
          <div style={{
            fontFamily: 'Courier New, monospace',
            fontSize: '10px',
            maxHeight: '150px',
            overflowY: 'auto',
            background: '#fff',
            padding: '5px',
            border: '1px solid #ACA899'
          }}>
            {debugInfo.slice(-15).map((msg, i) => (
              <div key={i}>{msg}</div>
            ))}
          </div>
        </XPWindow>
      )}
      
      {/* Audio Status Window - always visible when initialized */}
      {isInitialized && !needsUserInteraction && !waitingForMicrophone && (
        <XPWindow
          title="Audio Status"
          windowKey="audioStatus"
          style={{
            position: 'absolute',
            top: '240px',
            right: '20px',
            width: '200px',
            zIndex: 100
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: '11px',
            gap: '8px'
          }}>
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: getAudioStatusColor(),
              border: '2px solid #333',
              boxShadow: 'inset 0 0 3px rgba(0,0,0,0.5)'
            }} />
            <span style={{ color: '#000' }}>{getAudioStatusText()}</span>
          </div>
        </XPWindow>
      )}
      
      {/* Current Preset Window - always visible when initialized */}
      {isInitialized && !needsUserInteraction && !waitingForMicrophone && currentPreset && (
        <XPWindow
          title="Current Preset"
          windowKey="preset"
          style={{
            position: 'absolute',
            bottom: '20px',
            left: '20px',
            width: '300px',
            zIndex: 100
          }}
        >
          <div style={{
            fontSize: '11px',
            color: '#000'
          }}>
            <div style={{
              fontWeight: 'bold',
              marginBottom: '6px',
              color: '#003C74'
            }}>
              {currentPreset}
            </div>
            <div style={{
              fontSize: '10px',
              color: '#555',
              padding: '4px',
              background: '#E8E4D8',
              border: '1px solid #ACA899'
            }}>
              Preset {presetIndexRef.current + 1} of {presetKeys.length}
            </div>
          </div>
        </XPWindow>
      )}

      {/* Controls Window - only show if showOverlays is true */}
      {isInitialized && !needsUserInteraction && !waitingForMicrophone && showOverlays && (
        <XPWindow
          title="Keyboard Controls"
          windowKey="controls"
          style={{
            position: 'absolute',
            bottom: '20px',
            right: '20px',
            width: '250px',
            zIndex: 100
          }}
        >
          <div style={{
            fontSize: '11px',
            color: '#000',
            lineHeight: '1.8'
          }}>
            <div style={{
              padding: '4px',
              background: '#E8E4D8',
              border: '1px solid #ACA899',
              marginBottom: '4px'
            }}>
              <strong>Space / →</strong> Next Preset
            </div>
            <div style={{
              padding: '4px',
              background: '#E8E4D8',
              border: '1px solid #ACA899',
              marginBottom: '4px'
            }}>
              <strong>← / Backspace</strong> Previous
            </div>
            <div style={{
              padding: '4px',
              background: '#E8E4D8',
              border: '1px solid #ACA899',
              marginBottom: '4px'
            }}>
              <strong>R</strong> Random Preset
            </div>
            <div style={{
              padding: '4px',
              background: '#E8E4D8',
              border: '1px solid #ACA899'
            }}>
              <strong>H</strong> Hard Cut
            </div>
          </div>
        </XPWindow>
      )}

      {/* Loading Screen */}
      {!isInitialized && !error && butterchurnAvailable && !waitingForMicrophone && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#000',
          color: '#fff',
          fontSize: '18px'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div>Initializing Butterchurn...</div>
            <div style={{ fontSize: '14px', marginTop: '10px', opacity: 0.7 }}>
              {debugInfo.slice(-1)[0]}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Visualizer3D;