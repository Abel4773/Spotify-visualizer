// hooks/useAudioAnalyzer.js
import { useState, useRef, useEffect, useCallback } from 'react';
import MicrophoneAudioAnalyzer from '../audio/MicrophoneAudioAnalyzer';

export function useAudioAnalyzer() {
  const [micAnalyzer, setMicAnalyzer] = useState(null);
  const [micStatus, setMicStatus] = useState('uninitialized');
  const [audioData, setAudioData] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  
  const analyzerRef = useRef(null);

  // Initialize the audio analyzer
  const initializeAnalyzer = useCallback(async () => {
    try {
      console.log("Initializing audio analyzer...");
      
      if (analyzerRef.current) {
        analyzerRef.current.stop();
      }
      
      const analyzer = new MicrophoneAudioAnalyzer();
      
      analyzer.setCallbacks({
        onAudioData: (data) => {
          setAudioData(data);
        },
        onError: (error) => {
          console.error('Audio analyzer error:', error);
          setError(error.message || 'Audio analyzer error');
          setIsAnalyzing(false);
        },
        onStatusChange: (status) => {
          console.log('Audio analyzer status:', status);
          setMicStatus(status);
          if (status === 'analyzing') {
            setIsAnalyzing(true);
            setError(null);
          } else if (status === 'stopped') {
            setIsAnalyzing(false);
            setAudioData(null);
          }
        }
      });

      const success = await analyzer.initialize();
      
      if (success) {
        analyzerRef.current = analyzer;
        setMicAnalyzer(analyzer);
        setError(null);
        console.log("Audio analyzer initialized successfully");
        return true;
      } else {
        setError("Failed to initialize audio analyzer");
        return false;
      }
    } catch (err) {
      console.error("Failed to initialize audio analyzer:", err);
      setError(err.message || "Failed to initialize audio analyzer");
      return false;
    }
  }, []);

  // Start audio analysis
  const startAnalysis = useCallback(() => {
    if (!analyzerRef.current) {
      console.warn("Audio analyzer not initialized");
      return false;
    }
    
    const success = analyzerRef.current.start();
    if (success) {
      setIsAnalyzing(true);
      setError(null);
    }
    return success;
  }, []);

  // Stop audio analysis
  const stopAnalysis = useCallback(() => {
    if (!analyzerRef.current) {
      return;
    }
    
    analyzerRef.current.stop();
    setIsAnalyzing(false);
    setAudioData(null);
  }, []);

  // Toggle analysis state
  const toggleAnalysis = useCallback(() => {
    if (isAnalyzing) {
      stopAnalysis();
    } else {
      startAnalysis();
    }
  }, [isAnalyzing, startAnalysis, stopAnalysis]);

  // Get analyzer info for debugging
  const getAnalysisInfo = useCallback(() => {
    return analyzerRef.current?.getAnalysisInfo() || null;
  }, []);

  // Update analyzer settings
  const updateSettings = useCallback((settings) => {
    if (analyzerRef.current) {
      analyzerRef.current.updateSettings(settings);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (analyzerRef.current) {
        console.log("Cleaning up audio analyzer...");
        analyzerRef.current.stop();
        analyzerRef.current = null;
      }
    };
  }, []);

  return {
    // State
    micAnalyzer,
    micStatus,
    audioData,
    isAnalyzing,
    error,
    
    // Actions
    initializeAnalyzer,
    startAnalysis,
    stopAnalysis,
    toggleAnalysis,
    
    // Utilities
    getAnalysisInfo,
    updateSettings,
    
    // Computed
    isReady: micStatus === 'initialized' || micStatus === 'analyzing',
    hasRawAccess: (analyzerRef.current && typeof analyzerRef.current.isReadyForRawAccess === 'function') ? analyzerRef.current.isReadyForRawAccess() : false
  };
}