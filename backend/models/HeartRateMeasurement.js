const mongoose = require('mongoose');

const heartRateMeasurementSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Measurement Type
  measurementType: {
    type: String,
    required: true,
    enum: ['finger_ppg', 'face_ppg', 'chest_auscultation', 'baseline_training']
  },

  // Heart Rate Data
  heartRate: {
    type: Number,
    required: true,
    min: 30,
    max: 250
  },

  // Raw PPG Data (for AI processing)
  rawPpgData: [{
    timestamp: Number,
    value: Number
  }],

  // Measurement Conditions
  conditions: {
    brightness: {
      type: Number,
      min: 0,
      max: 100
    },
    handPosition: {
      type: String,
      enum: ['optimal', 'suboptimal', 'poor'],
      default: 'optimal'
    },
    flashUsed: {
      type: Boolean,
      default: false
    },
    duration: {
      type: Number,
      default: 60
    }
  },

  // AI Analysis
  aiAnalysis: {
    rhythm: {
      type: String,
      enum: ['normal', 'irregular', 'tachycardia', 'bradycardia', 'afib', 'unknown'],
      default: 'unknown'
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    anomalies: [{
      type: String,
      severity: String,
      timestamp: Number
    }],
    baselineDeviation: {
      type: Number,
      default: 0
    },
    // AFib Detection
    afibProbability: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    rrIrregularity: {
      type: Number,
      default: 0
    },
    hrv: {
      type: Number, // Heart Rate Variability in ms
      default: 0
    }
  },

  // Stroke Risk Score
  strokeRiskScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  strokeRiskFactors: {
    age: Number,
    bloodPressure: {
      systolic: Number,
      diastolic: Number
    },
    afib: Boolean,
    diabetes: Boolean,
    smoking: Boolean,
    previousStroke: Boolean
  },

  // Heart Sound Data (for chest auscultation)
  heartSoundData: {
    audioFile: String,
    s1Amplitude: Number,
    s2Amplitude: Number,
    murmurs: [{
      type: String,
      timing: String,
      intensity: String
    }]
  },

  // Status
  isBaseline: {
    type: Boolean,
    default: false
  },
  quality: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor'],
    default: 'good'
  },

  // Device Information
  deviceInfo: {
    deviceType: {
      type: String,
      enum: ['mobile', 'tablet', 'desktop', 'laptop'],
      required: true
    },
    platform: {
      type: String,
      enum: ['ios', 'android', 'web', 'desktop'],
      required: true
    },
    browser: String,
    cameraType: String,
    os: String
  },

  // Multi-platform Sync
  platform: {
    type: String,
    enum: ['mobile', 'web', 'desktop'],
    required: true
  },
  synced: {
    type: Boolean,
    default: true
  },
  offlineCreated: {
    type: Boolean,
    default: false
  },

  // Timestamps
  measurementDate: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient queries
heartRateMeasurementSchema.index({ user: 1, measurementDate: -1 });
heartRateMeasurementSchema.index({ user: 1, isBaseline: 1 });

module.exports = mongoose.model('HeartRateMeasurement', heartRateMeasurementSchema);
