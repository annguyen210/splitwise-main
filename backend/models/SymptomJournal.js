const mongoose = require('mongoose');

const symptomJournalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Symptom Details
  symptoms: [{
    type: {
      type: String,
      required: true,
      enum: ['chest_pain', 'shortness_of_breath', 'dizziness', 'palpitations', 'fatigue', 'headache', 'nausea', 'other']
    },
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe'],
      default: 'moderate'
    },
    description: {
      type: String,
      trim: true
    }
  }],
  
  // Context
  notes: {
    type: String,
    trim: true
  },
  
  // Related Measurements
  relatedMeasurement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HeartRateMeasurement'
  },
  heartRateAtTime: {
    type: Number
  },
  
  // Triggers
  possibleTriggers: [{
    type: String,
    enum: ['stress', 'exercise', 'caffeine', 'alcohol', 'medication', 'weather_change', 'other']
  }],
  
  // Location
  location: {
    latitude: Number,
    longitude: Number
  },
  
  // Platform
  platform: {
    type: String,
    enum: ['mobile', 'web', 'desktop'],
    required: true
  },
  
  // Sync
  synced: {
    type: Boolean,
    default: true
  },
  offlineCreated: {
    type: Boolean,
    default: false
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient queries
symptomJournalSchema.index({ user: 1, createdAt: -1 });
symptomJournalSchema.index({ user: 1, symptoms: 1 });

symptomJournalSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('SymptomJournal', symptomJournalSchema);
