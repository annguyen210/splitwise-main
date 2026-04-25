import * as tf from '@tensorflow/tfjs';

class FacePPGProcessor {
  constructor() {
    this.model = null;
    this.isInitialized = false;
    this.useGPU = false;
    this.frameBuffer = [];
    this.maxBufferFrames = 60; // 60 frames buffer (approx 1 second at 60fps)
    this.baselineBuffer = [];
    this.baselineMaxFrames = 300; // 5 seconds baseline
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      // Check if WebGL is available for GPU acceleration
      this.useGPU = tf.getBackend() === 'webgl';

      if (this.useGPU) {
        console.log('TensorFlow.js initialized with WebGL backend (GPU acceleration)');
      } else {
        console.log('TensorFlow.js initialized with CPU backend');
      }

      // Create a simple signal processing model for PPG
      this.model = await this.createPPGModel();
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize TensorFlow.js:', error);
      throw error;
    }
  }

  async createPPGModel() {
    // Create a lightweight model for signal processing
    const model = tf.sequential();

    // Input layer for PPG signal
    model.add(tf.layers.dense({
      units: 64,
      activation: 'relu',
      inputShape: [60] // 60 frames input
    }));

    model.add(tf.layers.dropout({ rate: 0.2 }));

    model.add(tf.layers.dense({
      units: 32,
      activation: 'relu'
    }));

    model.add(tf.layers.dense({
      units: 1,
      activation: 'sigmoid'
    }));

    model.compile({
      optimizer: 'adam',
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });

    return model;
  }

  // Extract green channel from video frame
  extractGreenChannel(imageData) {
    const { data, width, height } = imageData;
    const greenChannel = new Float32Array((width * height) / 4);

    let greenIndex = 0;
    for (let i = 1; i < data.length; i += 4) {
      greenChannel[greenIndex++] = data[i];
    }

    return greenChannel;
  }

  // Process video frame and extract PPG signal
  async processFrame(imageData) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Extract green channel (best for PPG)
    const greenChannel = this.extractGreenChannel(imageData);

    // Calculate average green value (brightness)
    const avgGreen = this.calculateAverage(greenChannel);

    // Add to buffer
    this.frameBuffer.push({
      timestamp: Date.now(),
      value: avgGreen
    });

    // Maintain buffer size
    if (this.frameBuffer.length > this.maxBufferFrames) {
      this.frameBuffer.shift();
    }

    // If buffer is full, process signal
    if (this.frameBuffer.length === this.maxBufferFrames) {
      return await this.analyzeSignal();
    }

    return null;
  }

  // Calculate average of array
  calculateAverage(arr) {
    return arr.reduce((sum, val) => sum + val, 0) / arr.length;
  }

  // Analyze PPG signal using TensorFlow.js
  async analyzeSignal() {
    // Extract signal values
    const signal = this.frameBuffer.map(f => f.value);

    // Normalize signal
    const normalized = this.normalizeSignal(signal);

    // Convert to tensor
    const tensor = tf.tensor2d([normalized]);

    // Use model for prediction (optional - can also use traditional signal processing)
    let prediction = null;
    if (this.model) {
      try {
        const pred = this.model.predict(tensor);
        prediction = await pred.data();
        pred.dispose();
      } catch (error) {
        console.error('Model prediction error:', error);
      }
    }

    tensor.dispose();

    // Calculate heart rate using traditional method (more reliable)
    const heartRate = this.calculateHeartRate(signal);

    // Calculate signal quality
    const quality = this.calculateSignalQuality(signal);

    return {
      heartRate,
      quality,
      signal,
      prediction: prediction ? prediction[0] : null,
      timestamp: Date.now()
    };
  }

  // Normalize signal to 0-1 range
  normalizeSignal(signal) {
    const min = Math.min(...signal);
    const max = Math.max(...signal);
    const range = max - min;
    
    if (range === 0) return signal.map(() => 0.5);
    
    return signal.map(val => (val - min) / range);
  }

  // Calculate heart rate from PPG signal
  calculateHeartRate(signal) {
    // Apply simple peak detection
    const peaks = this.detectPeaks(signal);
    
    if (peaks.length < 2) return 0;

    // Calculate average interval between peaks
    const intervals = [];
    for (let i = 1; i < peaks.length; i++) {
      intervals.push(peaks[i].index - peaks[i - 1].index);
    }

    const avgInterval = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;

    // Convert to BPM (assuming 60fps)
    if (avgInterval === 0) return 0;
    
    const bpm = Math.round((60 * 60) / avgInterval);
    
    // Filter unrealistic values
    return Math.max(40, Math.min(200, bpm));
  }

  // Detect peaks in signal
  detectPeaks(signal) {
    const peaks = [];
    const threshold = this.calculateAverage(signal) + this.calculateStdDev(signal) * 0.5;

    for (let i = 1; i < signal.length - 1; i++) {
      if (signal[i] > signal[i - 1] && 
          signal[i] > signal[i + 1] && 
          signal[i] > threshold) {
        peaks.push({
          index: i,
          value: signal[i]
        });
      }
    }

    return peaks;
  }

  // Calculate standard deviation
  calculateStdDev(arr) {
    const avg = this.calculateAverage(arr);
    const squareDiffs = arr.map(val => Math.pow(val - avg, 2));
    const avgSquareDiff = this.calculateAverage(squareDiffs);
    return Math.sqrt(avgSquareDiff);
  }

  // Calculate signal quality
  calculateSignalQuality(signal) {
    const stdDev = this.calculateStdDev(signal);
    const avg = this.calculateAverage(signal);
    
    // Signal quality based on signal-to-noise ratio
    const snr = stdDev / (avg || 1);
    
    if (snr > 0.3) return 'good';
    if (snr > 0.15) return 'fair';
    return 'poor';
  }

  // Update baseline
  updateBaseline(signal) {
    this.baselineBuffer.push(...signal);
    
    if (this.baselineBuffer.length > this.baselineMaxFrames) {
      this.baselineBuffer = this.baselineBuffer.slice(-this.baselineMaxFrames);
    }
  }

  // Get baseline statistics
  getBaselineStats() {
    if (this.baselineBuffer.length < 60) return null;

    const avg = this.calculateAverage(this.baselineBuffer);
    const stdDev = this.calculateStdDev(this.baselineBuffer);

    return {
      average: avg,
      stdDev,
      sampleCount: this.baselineBuffer.length
    };
  }

  // Compare signal to baseline for anomaly detection
  compareWithBaseline(signal) {
    const baseline = this.getBaselineStats();
    if (!baseline) return null;

    const currentAvg = this.calculateAverage(signal);
    const deviation = Math.abs(currentAvg - baseline.average) / baseline.stdDev;

    return {
      deviation,
      isAnomaly: deviation > 2, // 2 standard deviations
      severity: deviation > 3 ? 'high' : deviation > 2 ? 'medium' : 'low'
    };
  }

  // Clean up resources
  dispose() {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
    this.frameBuffer = [];
    this.baselineBuffer = [];
    this.isInitialized = false;
  }

  // Get memory usage
  getMemoryInfo() {
    return tf.memory();
  }

  // Clear tensors from memory
  async clearMemory() {
    await tf.disposeVariables();
    tf.engine().startScope();
    tf.engine().endScope();
  }
}

// Singleton instance
let instance = null;

export const getFacePPGProcessor = () => {
  if (!instance) {
    instance = new FacePPGProcessor();
  }
  return instance;
};

export default FacePPGProcessor;
