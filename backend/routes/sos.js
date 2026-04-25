const express = require('express');
const { body, validationResult } = require('express-validator');
const SOSAlert = require('../models/SOSAlert');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { triggerSOS, cancelFalseAlarm } = require('../services/sosService');

const router = express.Router();

// Manual SOS trigger
router.post('/trigger', auth, [
  body('latitude').optional({ nullable: true, checkFalsy: true }).isFloat(),
  body('longitude').optional({ nullable: true, checkFalsy: true }).isFloat(),
  body('notes').optional({ nullable: true, checkFalsy: true }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { latitude, longitude, notes } = req.body;

    const user = await User.findById(req.user._id);

    if (!user.guardianContact || !user.guardianContact.isActive) {
      return res.status(400).json({
        message: 'No active guardian contact. Please set up a guardian first.'
      });
    }

    const alert = await triggerSOS(req.user._id, {
      alertType: 'manual',
      location: {
        latitude,
        longitude,
        accuracy: 10
      },
      notes
    });

    res.status(201).json({
      message: 'SOS alert sent successfully',
      alert
    });
  } catch (error) {
    console.error('Trigger SOS error:', error);
    res.status(500).json({ message: 'Server error triggering SOS' });
  }
});

// Get user's SOS alerts
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;

    const query = { user: req.user._id };

    if (status) {
      query.status = status;
    }

    const alerts = await SOSAlert.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await SOSAlert.countDocuments(query);

    res.json({
      alerts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get SOS alerts error:', error);
    res.status(500).json({ message: 'Server error getting SOS alerts' });
  }
});

// Acknowledge SOS alert
router.put('/:id/acknowledge', auth, async (req, res) => {
  try {
    const alert = await SOSAlert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({ message: 'Alert not found' });
    }

    if (alert.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    alert.status = 'acknowledged';
    alert.response.acknowledgedBy = req.user._id;
    alert.response.acknowledgedAt = new Date();
    await alert.save();

    res.json({
      message: 'Alert acknowledged',
      alert
    });
  } catch (error) {
    console.error('Acknowledge alert error:', error);
    res.status(500).json({ message: 'Server error acknowledging alert' });
  }
});

// Resolve SOS alert
router.put('/:id/resolve', auth, [
  body('notes').optional({ nullable: true, checkFalsy: true }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const alert = await SOSAlert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({ message: 'Alert not found' });
    }

    if (alert.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { notes } = req.body;

    alert.status = 'resolved';
    alert.response.resolvedBy = req.user._id;
    alert.response.resolvedAt = new Date();
    alert.response.notes = notes;
    await alert.save();

    res.json({
      message: 'Alert resolved',
      alert
    });
  } catch (error) {
    console.error('Resolve alert error:', error);
    res.status(500).json({ message: 'Server error resolving alert' });
  }
});

// Cancel false alarm (within 15 seconds)
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const alert = await cancelFalseAlarm(req.params.id);

    if (alert.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      message: 'False alarm cancelled successfully',
      alert
    });
  } catch (error) {
    console.error('Cancel false alarm error:', error);
    if (error.message === 'Countdown already expired') {
      return res.status(400).json({ message: 'Countdown already expired. SOS has been activated.' });
    }
    res.status(500).json({ message: 'Server error cancelling false alarm' });
  }
});

module.exports = router;
