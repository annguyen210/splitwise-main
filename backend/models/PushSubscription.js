const mongoose = require('mongoose');

const pushSubscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  endpoint: {
    type: String,
    required: true
  },
  keys: {
    p256dh: {
      type: String,
      required: true
    },
    auth: {
      type: String,
      required: true
    }
  },
  platform: {
    type: String,
    enum: ['mobile', 'web', 'desktop'],
    default: 'web'
  },
  deviceType: {
    type: String,
    default: 'unknown'
  },
  userAgent: {
    type: String
  },
  active: {
    type: Boolean,
    default: true
  },
  lastUsed: {
    type: Date,
    default: Date.now
  },
  synced: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
pushSubscriptionSchema.index({ user: 1, active: 1 });
pushSubscriptionSchema.index({ endpoint: 1 });

// Update lastUsed timestamp when used
pushSubscriptionSchema.methods.updateLastUsed = function() {
  this.lastUsed = new Date();
  return this.save();
};

// Static method to get active subscriptions for a user
pushSubscriptionSchema.statics.getActiveSubscriptions = function(userId) {
  return this.find({ user: userId, active: true });
};

// Static method to deactivate subscription
pushSubscriptionSchema.statics.deactivateSubscription = function(endpoint) {
  return this.findOneAndUpdate(
    { endpoint },
    { active: false },
    { new: true }
  );
};

module.exports = mongoose.model('PushSubscription', pushSubscriptionSchema);
