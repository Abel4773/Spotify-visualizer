/**
 * MicrophoneAudioAnalyzer.js
 * Real-time microphone audio analysis compatible with existing Spotify visualizer
 * Fixed version with improved beat detection and tempo calculation
 */

class MicrophoneAudioAnalyzer {
  constructor() {
    this.audioContext = null;
    this.analyser = null;
    this.microphone = null;
    this.dataArray = null;
    this.timeDataArray = null;
    this.isActive = false;
    this.stream = null;
    this.animationFrameId = null; // Track animation frame for proper cleanup
    
    // Analysis parameters optimized for music
    this.fftSize = 2048;
    this.smoothingTimeConstant = 0.8;
    this.minDecibels = -90;
    this.maxDecibels = -10;
    
    // Beat detection
    this.beatHistory = [];
    this.beatThreshold = 0.3;
    this.lastBeatTime = 0;
    this.beatCooldown = 200; // ms between beats
    
    // Frequency band ranges (array indices for 2048 FFT at 44.1kHz)
    this.bassRange = { start: 0, end: 10 };
    this.midRange = { start: 10, end: 140 };
    this.trebleRange = { start: 140, end: 255 };
    
    // Performance tracking
    this.frameCount = 0;
    this.lastFrameTime = 0;
    this.analysisInterval = 16; // ~60fps but throttled
    
    // Callbacks
    this.onAudioData = null;
    this.onError = null;
    this.onStatusChange = null;
  }

  async initialize() {
    try {
      console.log("Requesting microphone access...");
      
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: 44100,
          channelCount: 1
        }
      });

      this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: 44100,
        latencyHint: 'interactive'
      });

      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = this.fftSize;
      this.analyser.smoothingTimeConstant = this.smoothingTimeConstant;
      this.analyser.minDecibels = this.minDecibels;
      this.analyser.maxDecibels = this.maxDecibels;

      this.microphone = this.audioContext.createMediaStreamSource(this.stream);
      this.microphone.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);
      this.timeDataArray = new Uint8Array(bufferLength);

      this.isActive = true;
      this.onStatusChange?.('initialized');
      
      console.log("Microphone analyzer initialized successfully");
      return true;

    } catch (error) {
      console.error("Failed to initialize microphone:", error);
      
      let errorMessage = "Microphone access failed";
      if (error.name === 'NotAllowedError') {
        errorMessage = "Microphone permission denied. Please allow microphone access and try again.";
      } else if (error.name === 'NotFoundError') {
        errorMessage = "No microphone found. Please connect a microphone and try again.";
      } else if (error.name === 'NotReadableError') {
        errorMessage = "Microphone is being used by another application.";
      }
      
      this.onError?.(new Error(errorMessage));
      return false;
    }
  }

  isReadyForRawAccess() {
    return this.isActive && 
           this.analyser && 
           this.audioContext && 
           this.audioContext.state === 'running';
  }

  getAudioContext() {
    return this.audioContext;
  }

  getRawAnalyserNode() {
    return this.analyser;
  }

  start() {
    if (!this.isActive || !this.analyser) {
      console.warn("Analyzer not initialized");
      return false;
    }

    console.log("Starting real-time audio analysis...");
    this.onStatusChange?.('analyzing');
    this.lastFrameTime = performance.now();
    this.analyze();
    return true;
  }

  // Fixed analysis loop with proper throttling and error handling
  analyze() {
    if (!this.isActive) {
      console.log("Analysis stopped - isActive is false");
      return;
    }

    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastFrameTime;

    // Throttle to prevent overwhelming the main thread
    if (deltaTime < this.analysisInterval) {
      this.animationFrameId = requestAnimationFrame(() => this.analyze());
      return;
    }

    try {
      // Verify analyzer is still valid
      if (!this.analyser || !this.dataArray) {
        console.warn("Analyzer or data arrays invalid, stopping analysis");
        this.isActive = false;
        return;
      }

      // Get frequency and time domain data
      this.analyser.getByteFrequencyData(this.dataArray);
      this.analyser.getByteTimeDomainData(this.timeDataArray);

      const audioData = this.extractAudioFeatures();
      
      // Only send data if callback exists and data is valid
      if (this.onAudioData && audioData) {
        this.onAudioData(audioData);
      }

      this.frameCount++;
      this.lastFrameTime = currentTime;

      // Log performance every 300 frames (about every 5 seconds at 60fps)
      if (this.frameCount % 300 === 0) {
        console.log(`Audio analysis: ${this.frameCount} frames processed`);
      }

    } catch (error) {
      console.error("Analysis error:", error);
      // Continue the loop even if there's an error, but reduce frequency
      this.analysisInterval = Math.min(this.analysisInterval * 1.1, 100);
    }

    // Continue analysis loop with proper cleanup tracking
    if (this.isActive) {
      this.animationFrameId = requestAnimationFrame(() => this.analyze());
    }
  }

  extractAudioFeatures() {
    const now = Date.now();
    
    try {
      const bass = this.getFrequencyBandAverage(this.bassRange.start, this.bassRange.end);
      const mid = this.getFrequencyBandAverage(this.midRange.start, this.midRange.end);
      const treble = this.getFrequencyBandAverage(this.trebleRange.start, this.trebleRange.end);
      const volume = this.calculateRMS();
      
      const { isBeat, beatProgress } = this.detectBeat(volume, now);
      const tempo = this.estimateTempo();
      
      const energy = Math.min(1, (bass * 0.3 + mid * 0.4 + treble * 0.3) * 1.2);
      const danceability = Math.min(1, (bass * 0.5 + volume * 0.3 + (isBeat ? 0.2 : 0)));

      return {
        bass,
        mid,
        treble,
        volume,
        isBeat,
        energy,
        danceability,
        tempo,
        beatProgress,
        timestamp: now
      };
    } catch (error) {
      console.error("Error extracting audio features:", error);
      return null;
    }
  }

  getFrequencyBandAverage(startBin, endBin) {
    if (!this.dataArray || startBin >= this.dataArray.length) return 0;
    
    let sum = 0;
    const actualEndBin = Math.min(endBin, this.dataArray.length - 1);
    const binCount = actualEndBin - startBin + 1;
    
    for (let i = startBin; i <= actualEndBin; i++) {
      sum += this.dataArray[i];
    }
    
    const average = (sum / binCount) / 255;
    return Math.min(1, average * 1.5);
  }

  calculateRMS() {
    if (!this.timeDataArray) return 0;
    
    let sum = 0;
    for (let i = 0; i < this.timeDataArray.length; i++) {
      const amplitude = (this.timeDataArray[i] - 128) / 128;
      sum += amplitude * amplitude;
    }
    
    const rms = Math.sqrt(sum / this.timeDataArray.length);
    return Math.min(1, rms * 2);
  }

  /**
   * Improved beat detection with better sensitivity and adaptive thresholding
   */
  detectBeat(currentVolume, timestamp) {
    this.beatHistory.push({ volume: currentVolume, time: timestamp });
    
    // Keep 5 seconds of history instead of 2
    this.beatHistory = this.beatHistory.filter(beat => 
      timestamp - beat.time < 5000
    );

    if (this.beatHistory.length < 10) { // Need more history for reliable detection
      return { isBeat: false, beatProgress: 0 };
    }
    
    // Add minimum volume threshold - ignore everything below this
    const MIN_VOLUME_GATE = 0.05; // 5% minimum volume to consider
    
    if (currentVolume < MIN_VOLUME_GATE) {
        return { isBeat: false, beatProgress: 0 };
    }
    
    this.beatHistory.push({ volume: currentVolume, time: timestamp });
    
    // Calculate both recent average and peak values
    const recentHistory = this.beatHistory.slice(-20); // Last 20 samples
    const avgVolume = recentHistory.reduce((sum, beat) => sum + beat.volume, 0) / recentHistory.length;
    const maxVolume = Math.max(...recentHistory.map(beat => beat.volume));
    
    // Use multiple thresholds for better detection
    //const dynamicThreshold = avgVolume * 1.15; // Lower threshold for sensitivity
    //const peakThreshold = avgVolume + (maxVolume - avgVolume) * 0.3; // Peak-based threshold

    const dynamicThreshold = Math.max(0.15, avgVolume * 1.15); // Minimum 15%
    const peakThreshold = Math.max(0.2, avgVolume + (maxVolume - avgVolume) * 0.3); // Minimum 20%
    
    // Beat detection with multiple criteria
    const volumeSpike = currentVolume > Math.max(dynamicThreshold, 0.2);
    const significantChange = currentVolume > peakThreshold;
    const cooldownPassed = (timestamp - this.lastBeatTime) > this.beatCooldown;
    
    const isBeat = (volumeSpike || significantChange) && cooldownPassed;

    if (isBeat) {
      this.lastBeatTime = timestamp;
      console.log("Beat detected! Volume:", Math.round(currentVolume * 100) + "%", 
                  "Threshold:", Math.round(dynamicThreshold * 100) + "%");
    }

    const estimatedBeatPeriod = 60000 / this.estimateTempo();
    const timeSinceLastBeat = timestamp - this.lastBeatTime;
    const beatProgress = Math.min(1, timeSinceLastBeat / estimatedBeatPeriod);

    return { isBeat, beatProgress };
  }

  /**
   * Improved tempo estimation with better interval analysis
   */
  estimateTempo() {
    if (this.beatHistory.length < 20) return 120; // Need more data

    // Find all potential beat times using a more sophisticated approach
    const beatTimes = [];
    const volumeThreshold = 0.15; // Lower threshold for potential beats
    
    for (let i = 2; i < this.beatHistory.length - 2; i++) {
      const current = this.beatHistory[i];
      const prev = this.beatHistory[i-1];
      const next = this.beatHistory[i+1];
      
      // Look for local maxima that exceed threshold
      const isLocalMax = current.volume > prev.volume && current.volume > next.volume;
      const isSignificant = current.volume > volumeThreshold;
      
      if (isLocalMax && isSignificant) {
        beatTimes.push(current.time);
      }
    }

    if (beatTimes.length < 4) return 120;

    // Calculate all intervals between consecutive beats
    const intervals = [];
    for (let i = 1; i < beatTimes.length; i++) {
      const interval = beatTimes[i] - beatTimes[i-1];
      // Accept wider range: 40-180 BPM (333-1500ms intervals)
      if (interval >= 333 && interval <= 1500) {
        intervals.push(interval);
      }
    }

    if (intervals.length < 3) return 120;

    // Try multiple approaches to find the most consistent tempo
    const tempos = intervals.map(interval => 60000 / interval);
    
    // Simple average
    const avgTempo = tempos.reduce((sum, tempo) => sum + tempo, 0) / tempos.length;
    
    // Remove outliers and average
    const sortedTempos = [...tempos].sort((a, b) => a - b);
    const q1 = sortedTempos[Math.floor(sortedTempos.length * 0.25)];
    const q3 = sortedTempos[Math.floor(sortedTempos.length * 0.75)];
    const iqr = q3 - q1;
    const outlierThreshold = 1.5 * iqr;
    
    const filteredTempos = sortedTempos.filter(tempo => 
      tempo >= (q1 - outlierThreshold) && tempo <= (q3 + outlierThreshold)
    );
    
    const robustAvg = filteredTempos.length > 0 ? 
      filteredTempos.reduce((sum, tempo) => sum + tempo, 0) / filteredTempos.length : avgTempo;
    
    const finalTempo = Math.max(60, Math.min(180, Math.round(robustAvg)));
    
    // Log tempo changes for debugging
    if (Math.abs(finalTempo - 120) > 10) {
      console.log("Tempo detected:", finalTempo, "BPM from", intervals.length, "intervals");
    }
    
    return finalTempo;
  }

  // Improved stop method with proper cleanup
  stop() {
    console.log("Stopping microphone analysis...");
    this.isActive = false;
    
    // Cancel any pending animation frame
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    
    // Use setTimeout to ensure analysis loop has stopped
    setTimeout(() => {
      try {
        if (this.stream) {
          this.stream.getTracks().forEach(track => {
            track.stop();
            console.log("Microphone track stopped");
          });
          this.stream = null;
        }
        
        if (this.microphone) {
          this.microphone.disconnect();
          this.microphone = null;
        }
        
        // Only close audio context if we're not sharing it
        if (this.audioContext && this.audioContext.state !== 'closed') {
          this.audioContext.close();
          this.audioContext = null;
        }
        
        // Clear data arrays
        this.dataArray = null;
        this.timeDataArray = null;
        this.analyser = null;
        
        // Clear beat detection history
        this.beatHistory = [];
        this.lastBeatTime = 0;
        this.frameCount = 0;
        
        this.onStatusChange?.('stopped');
        console.log("Microphone analyzer stopped and cleaned up");
        
      } catch (error) {
        console.error("Error during cleanup:", error);
      }
    }, 100);
  }

  getStatus() {
    if (!this.audioContext) return 'uninitialized';
    if (this.audioContext.state === 'suspended') return 'suspended';
    if (this.isActive && this.analyser) return 'analyzing';
    return this.audioContext.state;
  }

  setCallbacks({ onAudioData, onError, onStatusChange }) {
    this.onAudioData = onAudioData;
    this.onError = onError;
    this.onStatusChange = onStatusChange;
    
    console.log("Callbacks set:", {
      hasAudioDataCallback: !!onAudioData,
      hasErrorCallback: !!onError,
      hasStatusCallback: !!onStatusChange
    });
  }

  updateSettings({ 
    fftSize, 
    smoothingTimeConstant, 
    beatThreshold,
    bassRange,
    midRange, 
    trebleRange 
  }) {
    console.log("Updating analyzer settings...");
    
    if (fftSize && this.analyser && fftSize !== this.fftSize) {
      this.fftSize = fftSize;
      this.analyser.fftSize = fftSize;
      
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);
      this.timeDataArray = new Uint8Array(bufferLength);
      
      console.log("FFT size updated to", fftSize, "buffer length:", bufferLength);
    }
    
    if (smoothingTimeConstant !== undefined && this.analyser) {
      this.smoothingTimeConstant = smoothingTimeConstant;
      this.analyser.smoothingTimeConstant = smoothingTimeConstant;
      console.log("Smoothing updated to", smoothingTimeConstant);
    }
    
    if (beatThreshold !== undefined) {
      this.beatThreshold = beatThreshold;
      console.log("Beat threshold updated to", beatThreshold);
    }
    
    if (bassRange) this.bassRange = bassRange;
    if (midRange) this.midRange = midRange;
    if (trebleRange) this.trebleRange = trebleRange;
  }

  getAnalysisInfo() {
    if (!this.dataArray) return null;
    
    return {
      isActive: this.isActive,
      bufferLength: this.dataArray.length,
      sampleRate: this.audioContext?.sampleRate,
      fftSize: this.fftSize,
      beatHistoryLength: this.beatHistory.length,
      frameCount: this.frameCount,
      currentBass: this.getFrequencyBandAverage(this.bassRange.start, this.bassRange.end),
      currentMid: this.getFrequencyBandAverage(this.midRange.start, this.midRange.end),
      currentTreble: this.getFrequencyBandAverage(this.trebleRange.start, this.trebleRange.end),
      currentVolume: this.calculateRMS(),
      estimatedTempo: this.estimateTempo()
    };
  }
}

export default MicrophoneAudioAnalyzer;