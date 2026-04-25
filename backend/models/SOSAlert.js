const mongoose = require('mongoose');

const sosAlertSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Alert Type
  alertType: {
    type: String,
    required: true,
    enum: ['manual', 'automatic', 'heart_rate_anomaly', 'system']
  },

  // Heart Rate Trigger (if automatic)
  triggerData: {
    heartRate: Number,
    baselineDeviation: Number,
    rhythm: String,
    measurementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HeartRateMeasurement'
    }
  },

  // Guardian Notification
  guardian: {
    name: String,
    phoneNumber: String,
    email: String,
    relationship: String,
    notified: {
      type: Boolean,
      default: false
    },
    notifiedAt: Date,
    notificationChannels: [{
      type: String,
      success: Boolean,
      error: String
    }]
  },

  // Location Data
  location: {
    latitude: Number,
    longitude: Number,
    accuracy: Number,
    address: String
  },

  // Status
  status: {
    type: String,
    enum: ['pending', 'sent', 'acknowledged', 'resolved', 'activated', 'cancelled'],
    default: 'pending'
  },

  // False Alarm Check
  falseAlarmCheck: {
    enabled: {
      type: Boolean,
      default: true
    },
    countdownStarted: {
      type: Boolean,
      default: false
    },
    countdownEndsAt: Date,
    cancelled: {
      type: Boolean,
      default: false
    }
  },

  // Response
  response: {
    acknowledgedBy: String,
    acknowledgedAt: Date,
    resolvedBy: String,
    resolvedAt: Date,
    notes: String
  },

  // Medical Information Sent
  medicalInfoSent: {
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

// Update timestamp on save
sosAlertSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Index for efficient queries
sosAlertSchema.index({ user: 1, createdAt: -1 });
sosAlertSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('SOSAlert', sosAlertSchema);
