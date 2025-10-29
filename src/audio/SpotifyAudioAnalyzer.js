// SpotifyAudioAnalyzer.js - Handles Spotify Audio Features API (fallback for Audio Analysis)

export class SpotifyAudioAnalyzer {
  constructor(token) {
    this.token = token;
    this.currentTrackFeatures = null;
    this.currentTrackId = null;
    this.featuresCache = new Map();
    this.startTime = null;
  }

  // Fetch basic audio features (this works with standard scopes)
  async fetchAudioFeatures(trackId) {
    if (this.featuresCache.has(trackId)) {
      return this.featuresCache.get(trackId);
    }

    try {
      console.log("🎼 Fetching audio features for track:", trackId);
      const response = await fetch(`https://api.spotify.com/v1/audio-features/${trackId}`, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (!response.ok) {
        if (response.status === 403) {
          console.error("❌ 403 Forbidden: Check your Spotify app permissions");
          return null;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const features = await response.json();
      console.log("✅ Audio features loaded:", features);
      
      // Cache the features
      this.featuresCache.set(trackId, features);
      
      return features;
    } catch (error) {
      console.error('Failed to fetch audio features:', error);
      return null;
    }
  }

  // Try to fetch detailed audio analysis (requires special Spotify approval)
  async fetchAudioAnalysis(trackId) {
    try {
      console.log("🎵 Attempting to fetch detailed audio analysis...");
      const response = await fetch(`https://api.spotify.com/v1/audio-analysis/${trackId}`, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (response.status === 403) {
        console.log("⚠️ Audio Analysis API not available (requires special Spotify approval)");
        console.log("📊 Using basic audio features instead");
        return null;
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const analysis = await response.json();
      console.log("✅ Detailed audio analysis loaded");
      return analysis;
    } catch (error) {
      console.log("ℹ️ Detailed analysis not available, using basic features");
      return null;
    }
  }

  // Set the current track and fetch its features
  async setCurrentTrack(trackId, positionMs = 0) {
    if (this.currentTrackId === trackId) {
      return; // Already analyzing this track
    }

    this.currentTrackId = trackId;
    this.startTime = Date.now() - positionMs;

    // Try to get both detailed analysis and basic features
    const [analysis, features] = await Promise.all([
      this.fetchAudioAnalysis(trackId),
      this.fetchAudioFeatures(trackId)
    ]);

    if (features) {
      this.currentTrackFeatures = {
        analysis, // Will be null if not available
        features,
        trackId,
        startTime: this.startTime
      };
      console.log('✅ Track data loaded for:', trackId);
    } else {
      console.error('❌ Failed to load any track data');
      this.currentTrackFeatures = null;
    }
  }

  // Generate real-time audio data based on track features and position
  getRealTimeAudioData(positionMs) {
    if (!this.currentTrackFeatures) {
      return null;
    }

    const { analysis, features } = this.currentTrackFeatures;
    const currentTime = positionMs / 1000;

    // If we have detailed analysis, use it
    if (analysis && analysis.segments) {
      return this.getDetailedAudioData(analysis, features, currentTime);
    }

    // Otherwise, generate synthetic data from basic features
    return this.getSyntheticAudioData(features, currentTime, positionMs);
  }

  // Use detailed analysis data (if available)
  getDetailedAudioData(analysis, features, currentTime) {
    const { segments, beats } = analysis;
    
    const currentSegment = this.findCurrentItem(segments, currentTime);
    const currentBeat = this.findCurrentItem(beats, currentTime);

    if (!currentSegment) {
      return null;
    }

    // Extract real pitch and timbre data
    const pitches = currentSegment.pitches || [];
    const timbre = currentSegment.timbre || [];

    const bass = this.calculateFrequencyRange(pitches, timbre, 'bass');
    const mid = this.calculateFrequencyRange(pitches, timbre, 'mid');
    const treble = this.calculateFrequencyRange(pitches, timbre, 'treble');
    const volume = this.normalizeDbToLinear(currentSegment.loudness_max);

    const isBeat = currentBeat && Math.abs(currentTime - currentBeat.start) < 0.1;
    const timeSinceLastBeat = currentBeat ? (currentTime - currentBeat.start) : 0;
    const beatProgress = currentBeat ? Math.min(timeSinceLastBeat / currentBeat.duration, 1) : 0;

    return {
      bass, mid, treble, volume,
      isBeat, beatProgress, timeSinceLastBeat,
      tempo: features?.tempo || 120,
      energy: features?.energy || 0.5,
      danceability: features?.danceability || 0.5,
      valence: features?.valence || 0.5,
      pitches, timbre,
      currentTime,
      timestamp: Date.now(),
      dataSource: 'detailed_analysis'
    };
  }

  // Generate synthetic audio data from basic features
  getSyntheticAudioData(features, currentTime, positionMs) {
    const tempo = features.tempo || 120;
    const energy = features.energy || 0.5;
    const danceability = features.danceability || 0.5;
    const valence = features.valence || 0.5;
    const loudness = features.loudness || -10;
    
    // Calculate beat timing from tempo
    const beatDuration = 60 / tempo; // seconds per beat
    const beatPosition = (currentTime % beatDuration) / beatDuration;
    const isBeat = beatPosition < 0.1; // First 10% of beat

    // Generate synthetic frequency data based on audio features
    const time = currentTime * 2; // For animation variation
    
    // Use audio features to influence frequency simulation
    const bassBase = Math.max(0.1, energy * 0.7 + (1 - features.acousticness || 0.5) * 0.3);
    const midBase = Math.max(0.1, danceability * 0.6 + energy * 0.4);
    const trebleBase = Math.max(0.1, valence * 0.5 + energy * 0.3 + (features.acousticness || 0.5) * 0.2);

    // Add rhythmic variation
    const rhythmicVariation = Math.sin(time * (tempo / 60) * 2 * Math.PI) * 0.3 + 0.7;
    
    const bass = Math.max(0, Math.min(1, bassBase * rhythmicVariation + (isBeat ? 0.3 : 0)));
    const mid = Math.max(0, Math.min(1, midBase * rhythmicVariation + (isBeat ? 0.2 : 0)));
    const treble = Math.max(0, Math.min(1, trebleBase * rhythmicVariation + (isBeat ? 0.1 : 0)));
    
    // Volume from loudness (dB to linear)
    const volume = this.normalizeDbToLinear(loudness) * energy;

    // Synthetic pitch data (12-tone chromatic)
    const pitches = Array.from({ length: 12 }, (_, i) => {
      const note = (features.key || 0) + i;
      const strength = Math.max(0, Math.sin((currentTime + i) * Math.PI) * energy);
      return strength;
    });

    return {
      bass, mid, treble, volume,
      isBeat,
      beatProgress: beatPosition,
      timeSinceLastBeat: beatPosition * beatDuration,
      tempo,
      energy,
      danceability,
      valence,
      acousticness: features.acousticness || 0.5,
      instrumentalness: features.instrumentalness || 0.5,
      pitches,
      timbre: [loudness, energy * 50, valence * 30], // Synthetic timbre
      currentTime,
      timestamp: Date.now(),
      dataSource: 'synthetic_from_features'
    };
  }

  // Find current item in time-based array
  findCurrentItem(items, currentTime) {
    if (!items || items.length === 0) return null;

    // Simple linear search for now
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (currentTime >= item.start && currentTime < (item.start + item.duration)) {
        return item;
      }
    }

    return items[items.length - 1]; // Return last item if past the end
  }

  // Calculate frequency ranges from pitch and timbre data
  calculateFrequencyRange(pitches, timbre, range) {
    if (!pitches.length) return 0;

    switch (range) {
      case 'bass':
        const bassWeight = (pitches[0] + pitches[1] + pitches[11]) / 3;
        const lowTimbre = timbre[0] || 0;
        return Math.max(0, Math.min(1, (bassWeight + Math.max(0, lowTimbre / 50)) / 2));
        
      case 'mid':
        const midWeight = (pitches[3] + pitches[4] + pitches[5] + pitches[6]) / 4;
        const midTimbre = (timbre[1] + timbre[2]) / 2 || 0;
        return Math.max(0, Math.min(1, (midWeight + Math.max(0, midTimbre / 30)) / 2));
        
      case 'treble':
        const trebleWeight = (pitches[7] + pitches[8] + pitches[9] + pitches[10]) / 4;
        const highTimbre = timbre[3] || 0;
        return Math.max(0, Math.min(1, (trebleWeight + Math.max(0, highTimbre / 20)) / 2));
        
      default:
        return 0;
    }
  }

  // Convert dB to linear scale (0-1)
  normalizeDbToLinear(dbValue) {
    if (typeof dbValue !== 'number') return 0.5;
    
    const minDb = -60;
    const maxDb = 0;
    const clampedDb = Math.max(minDb, Math.min(maxDb, dbValue));
    
    return (clampedDb - minDb) / (maxDb - minDb);
  }

  // Clean up
  dispose() {
    this.currentTrackFeatures = null;
    this.currentTrackId = null;
    this.featuresCache.clear();
  }
}