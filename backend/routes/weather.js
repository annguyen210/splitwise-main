const express = require('express');
const auth = require('../middleware/auth');
const weatherService = require('../services/weatherService');
const User = require('../models/User');

const router = express.Router();

// Get current weather for user's location
router.get('/current', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user.location || !user.location.latitude || !user.location.longitude) {
      return res.status(400).json({ 
        message: 'Location not set. Please update your profile with your location.' 
      });
    }

    const weather = await weatherService.getWeatherByLocation(
      user.location.latitude,
      user.location.longitude
    );

    if (!weather) {
      return res.status(503).json({ 
        message: 'Weather service unavailable' 
      });
    }

    res.json({ weather });
  } catch (error) {
    console.error('Get weather error:', error);
    res.status(500).json({ message: 'Server error getting weather' });
  }
});

// Get weather forecast
router.get('/forecast', auth, async (req, res) => {
  try {
    const { days = 5 } = req.query;
    const user = await User.findById(req.user._id);
    
    if (!user.location || !user.location.latitude || !user.location.longitude) {
      return res.status(400).json({ 
        message: 'Location not set. Please update your profile with your location.' 
      });
    }

    const forecast = await weatherService.getForecast(
      user.location.latitude,
      user.location.longitude,
      parseInt(days)
    );

    if (!forecast) {
      return res.status(503).json({ 
        message: 'Weather service unavailable' 
      });
    }

    res.json({ forecast });
  } catch (error) {
    console.error('Get forecast error:', error);
    res.status(500).json({ message: 'Server error getting forecast' });
  }
});

// Update user location
router.put('/location', auth, async (req, res) => {
  try {
    const { latitude, longitude, city, country } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({ 
        message: 'Latitude and longitude are required' 
      });
    }

    const user = await User.findById(req.user._id);
    user.location = {
      latitude,
      longitude,
      city: city || user.location?.city,
      country: country || user.location?.country
    };
    await user.save();

    res.json({
      message: 'Location updated successfully',
      location: user.location
    });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ message: 'Server error updating location' });
  }
});

// Check for temperature drop alert
router.get('/check-alert', auth, async (req, res) => {
  try {
    const { previousTemp } = req.query;
    const user = await User.findById(req.user._id);
    
    if (!user.location || !user.location.latitude || !user.location.longitude) {
      return res.status(400).json({ 
        message: 'Location not set. Please update your profile with your location.' 
      });
    }

    const alert = await weatherService.checkTemperatureDrop(
      user.location.latitude,
      user.location.longitude,
      previousTemp ? parseFloat(previousTemp) : null
    );

    res.json({ alert });
  } catch (error) {
    console.error('Check alert error:', error);
    res.status(500).json({ message: 'Server error checking alert' });
  }
});

module.exports = router;
