const mongoose = require('mongoose');

const medicationReminderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Medication Details
  name: {
    type: String,
    required: true,
    trim: true
  },
  dosage: {
    type: String,
    required: true,
    trim: true
  },
  frequency: {
    type: String,
    required: true,
    enum: ['once_daily', 'twice_daily', 'three_times_daily', 'four_times_daily', 'as_needed', 'weekly']
  },
  
  // Schedule
  reminderTimes: [{
    type: String, // Format: "HH:MM"
    required: true
  }],
  daysOfWeek: [{
    type: Number, // 0-6 (Sunday-Saturday)
    min: 0,
    max: 6
  }],
  
  // OCR Data
  ocrData: {
    imageUrl: String,
    rawText: String,
    confidence: Number
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  startDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  
  // Notes
  notes: {
    type: String,
    trim: true
  },
  
  // Notification History
  lastNotificationSent: Date,
  totalNotificationsSent: {
    type: Number,
    default: 0
  },
  takenCount: {
    type: Number,
    default: 0
  },
  missedCount: {
    type: Number,
    default: 0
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
medicationReminderSchema.index({ user: 1, isActive: 1 });
medicationReminderSchema.index({ user: 1, reminderTimes: 1 });

medicationReminderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('MedicationReminder', medicationReminderSchema);
