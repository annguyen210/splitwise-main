const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');
const passport = require('../config/passport');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Register user with medical information
router.post('/register', [
  body('username').isLength({ min: 3, max: 30 }).trim().withMessage('Username must be 3-30 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('firstName').notEmpty().trim().withMessage('First name is required'),
  body('lastName').notEmpty().trim().withMessage('Last name is required'),
  body('age').isInt({ min: 0, max: 150 }).withMessage('Valid age is required'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Valid gender is required'),
  body('medicalHistory').optional({ nullable: true, checkFalsy: true }).trim(),
  body('bloodType').optional({ nullable: true, checkFalsy: true }).isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown']),
  body('allergies').optional({ nullable: true, checkFalsy: true }).trim(),
  body('medications').optional({ nullable: true, checkFalsy: true }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      username,
      email,
      password,
      firstName,
      lastName,
      age,
      gender,
      medicalHistory,
      bloodType,
      allergies,
      medications,
      phoneNumber
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'User with this email or username already exists'
      });
    }

    // Create new user with medical information
    const user = new User({
      username,
      email,
      password,
      firstName,
      lastName,
      age,
      gender,
      medicalHistory: medicalHistory || '',
      bloodType: bloodType || 'unknown',
      allergies: allergies || '',
      medications: medications || '',
      phoneNumber: phoneNumber || ''
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        age: user.age,
        gender: user.gender,
        medicalHistory: user.medicalHistory,
        bloodType: user.bloodType,
        allergies: user.allergies,
        medications: user.medications,
        avatar: user.avatar,
        phoneNumber: user.phoneNumber,
        onboardingComplete: user.onboardingComplete,
        heartPrintComplete: user.heartPrintComplete,
        guardianContact: user.guardianContact
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// Login user
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        age: user.age,
        gender: user.gender,
        medicalHistory: user.medicalHistory,
        bloodType: user.bloodType,
        allergies: user.allergies,
        medications: user.medications,
        avatar: user.avatar,
        phoneNumber: user.phoneNumber,
        onboardingComplete: user.onboardingComplete,
        heartPrintComplete: user.heartPrintComplete,
        guardianContact: user.guardianContact
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        username: req.user.username,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        age: req.user.age,
        gender: req.user.gender,
        medicalHistory: req.user.medicalHistory,
        bloodType: req.user.bloodType,
        allergies: req.user.allergies,
        medications: req.user.medications,
        avatar: req.user.avatar,
        phoneNumber: req.user.phoneNumber,
        onboardingComplete: req.user.onboardingComplete,
        heartPrintComplete: req.user.heartPrintComplete,
        guardianContact: req.user.guardianContact
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile (including medical information)
router.put('/profile', auth, [
  body('firstName').optional({ nullable: true, checkFalsy: true }).notEmpty().trim(),
  body('lastName').optional({ nullable: true, checkFalsy: true }).notEmpty().trim(),
  body('age').optional({ nullable: true, checkFalsy: true }).isInt({ min: 0, max: 150 }),
  body('medicalHistory').optional({ nullable: true, checkFalsy: true }).trim(),
  body('bloodType').optional({ nullable: true, checkFalsy: true }).isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown']),
  body('allergies').optional({ nullable: true, checkFalsy: true }).trim(),
  body('medications').optional({ nullable: true, checkFalsy: true }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      firstName,
      lastName,
      age,
      medicalHistory,
      bloodType,
      allergies,
      medications,
      phoneNumber,
      avatar
    } = req.body;

    const updateData = {};

    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (age !== undefined) updateData.age = age;
    if (medicalHistory !== undefined) updateData.medicalHistory = medicalHistory;
    if (bloodType !== undefined) updateData.bloodType = bloodType;
    if (allergies !== undefined) updateData.allergies = allergies;
    if (medications !== undefined) updateData.medications = medications;
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;
    if (avatar !== undefined) updateData.avatar = avatar;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        age: user.age,
        gender: user.gender,
        medicalHistory: user.medicalHistory,
        bloodType: user.bloodType,
        allergies: user.allergies,
        medications: user.medications,
        avatar: user.avatar,
        phoneNumber: user.phoneNumber,
        onboardingComplete: user.onboardingComplete,
        heartPrintComplete: user.heartPrintComplete,
        guardianContact: user.guardianContact
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

// Set guardian contact (SOS)
router.put('/guardian', auth, [
  body('name').notEmpty().trim().withMessage('Guardian name is required'),
  body('phoneNumber').notEmpty().trim().withMessage('Guardian phone number is required'),
  body('relationship').optional({ nullable: true, checkFalsy: true }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, phoneNumber, relationship } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        guardianContact: {
          name,
          phoneNumber,
          relationship: relationship || 'relative',
          isActive: true
        }
      },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Guardian contact saved successfully',
      guardianContact: user.guardianContact
    });
  } catch (error) {
    console.error('Set guardian error:', error);
    res.status(500).json({ message: 'Server error setting guardian' });
  }
});

// Complete onboarding
router.put('/onboarding/complete', auth, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { onboardingComplete: true },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Onboarding completed successfully',
      user: {
        id: user._id,
        onboardingComplete: user.onboardingComplete,
        heartPrintComplete: user.heartPrintComplete
      }
    });
  } catch (error) {
    console.error('Complete onboarding error:', error);
    res.status(500).json({ message: 'Server error completing onboarding' });
  }
});

// SSO Routes (Google OAuth)

// Initiate Google OAuth
router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email']
}));

// Google OAuth callback
router.get('/google/callback', passport.authenticate('google', { session: false }), (req, res) => {
  try {
    const token = generateToken(req.user._id);

    // Redirect to frontend with token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/callback?token=${token}&sso=google`);
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/login?error=oauth_failed`);
  }
});

// SSO Link Account (for existing users)
router.post('/sso/link', auth, [
  body('provider').isIn(['google', 'facebook', 'apple']).withMessage('Valid provider is required'),
  body('providerId').notEmpty().withMessage('Provider ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { provider, providerId } = req.body;

    const user = await User.findById(req.user._id);

    user.ssoProvider = provider;
    user.ssoProviderId = providerId;
    user.ssoId = `${provider}_${providerId}`;

    await user.save();

    res.json({
      message: 'SSO account linked successfully',
      user: {
        id: user._id,
        ssoProvider: user.ssoProvider,
        ssoId: user.ssoId
      }
    });
  } catch (error) {
    console.error('Link SSO account error:', error);
    res.status(500).json({ message: 'Server error linking SSO account' });
  }
});

// SSO Unlink Account
router.post('/sso/unlink', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Only unlink SSO if user has a password
    if (!user.password) {
      return res.status(400).json({
        message: 'Cannot unlink SSO account. Please set a password first.'
      });
    }

    user.ssoProvider = null;
    user.ssoProviderId = null;
    user.ssoId = null;

    await user.save();

    res.json({
      message: 'SSO account unlinked successfully'
    });
  } catch (error) {
    console.error('Unlink SSO account error:', error);
    res.status(500).json({ message: 'Server error unlinking SSO account' });
  }
});

module.exports = router;
