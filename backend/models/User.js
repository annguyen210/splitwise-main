const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: function () {
      return !this.ssoProvider; // Password not required for SSO users
    },
    minlength: 6
  },

  // SSO (Single Sign-On) fields
  ssoProvider: {
    type: String,
    enum: ['google', 'facebook', 'apple', null],
    default: null
  },
  ssoProviderId: {
    type: String,
    default: null
  },
  ssoId: {
    type: String,
    unique: true,
    sparse: true,
    default: null
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },

  // Medical Information
  age: {
    type: Number,
    required: true,
    min: 0,
    max: 150
  },
  gender: {
    type: String,
    required: true,
    enum: ['male', 'female', 'other']
  },
  medicalHistory: {
    type: String,
    trim: true,
    default: ''
  },
  bloodType: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'],
    default: 'unknown'
  },
  allergies: {
    type: String,
    trim: true,
    default: ''
  },
  medications: {
    type: String,
    trim: true,
    default: ''
  },

  // Onboarding Status
  onboardingComplete: {
    type: Boolean,
    default: false
  },
  heartPrintComplete: {
    type: Boolean,
    default: false
  },
  heartPrintMeasurements: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HeartRateMeasurement'
  }],

  // Guardian Contact
  guardianContact: {
    name: {
      type: String,
      trim: true,
      default: ''
    },
    phoneNumber: {
      type: String,
      trim: true,
      default: ''
    },
    relationship: {
      type: String,
      trim: true,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: false
    }
  },

  avatar: {
    type: String,
    default: ''
  },
  phoneNumber: {
    type: String,
    default: ''
  },

  // Multi-platform Support
  platforms: [{
    type: String,
    enum: ['mobile', 'web', 'desktop'],
    required: true
  }],
  ssoId: {
    type: String,
    unique: true,
    sparse: true
  },
  lastSyncTime: {
    type: Date,
    default: Date.now
  },

  // Medical Data for Stroke Risk Score
  bloodPressure: {
    systolic: {
      type: Number,
      default: 120
    },
    diastolic: {
      type: Number,
      default: 80
    },
    lastMeasured: {
      type: Date
    }
  },

  // Notification Preferences
  notificationPreferences: {
    email: {
      type: Boolean,
      default: true
    },
    sms: {
      type: Boolean,
      default: true
    },
    push: {
      type: Boolean,
      default: true
    },
    zalo: {
      type: Boolean,
      default: false
    },
    weather: {
      type: Boolean,
      default: true
    },
    medication: {
      type: Boolean,
      default: true
    },
    weeklyReport: {
      type: Boolean,
      default: true
    }
  },

  // Location for Weather Alerts
  location: {
    latitude: {
      type: Number
    },
    longitude: {
      type: Number
    },
    city: {
      type: String
    },
    country: {
      type: String
    }
  },

  isActive: {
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

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update timestamp on save
userSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('User', userSchema);
