const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

// Google OAuth Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback',
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Check if user already exists with this Google ID
        let user = await User.findOne({ ssoProvider: 'google', ssoProviderId: profile.id });

        if (user) {
          return done(null, user);
        }

        // Check if user exists with the same email
        user = await User.findOne({ email: profile.emails[0].value });

        if (user) {
          // Link Google account to existing user
          user.ssoProvider = 'google';
          user.ssoProviderId = profile.id;
          user.ssoId = `google_${profile.id}`;
          await user.save();
          return done(null, user);
        }

        // Create new user with Google account
        user = new User({
          username: profile.emails[0].value.split('@')[0],
          email: profile.emails[0].value,
          password: Math.random().toString(36).slice(-8), // Random password for SSO users
          firstName: profile.name.givenName,
          lastName: profile.name.familyName,
          age: 30, // Default age, will be updated during onboarding
          gender: 'other', // Default gender, will be updated during onboarding
          ssoProvider: 'google',
          ssoProviderId: profile.id,
          ssoId: `google_${profile.id}`,
          onboardingComplete: false,
          heartPrintComplete: false
        });

        await user.save();
        return done(null, user);
      } catch (error) {
        console.error('Google OAuth error:', error);
        return done(error, null);
      }
    }
  )
);

// Serialize user for session
passport.serializeUser((user, done) => {
  done(null, user._id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id).select('-password');
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;
