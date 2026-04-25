const express = require('express');
const { body, validationResult } = require('express-validator');
const PushSubscription = require('../models/PushSubscription');
const auth = require('../middleware/auth');
const { getPublicVapidKey, sendPushNotification } = require('../services/pushNotificationService');

const router = express.Router();

// Get public VAPID key for subscription
router.get('/vapid-public-key', (req, res) => {
  try {
    const publicKey = getPublicVapidKey();
    res.json({ publicKey });
  } catch (error) {
    console.error('Get VAPID key error:', error);
    res.status(500).json({ message: 'Server error getting VAPID key' });
  }
});

// Subscribe to push notifications
router.post('/subscribe', auth, [
  body('endpoint').isURL().withMessage('Valid endpoint is required'),
  body('keys.p256dh').notEmpty().withMessage('p256dh key is required'),
  body('keys.auth').notEmpty().withMessage('auth key is required'),
  body('platform').optional({ nullable: true, checkFalsy: true }).isIn(['mobile', 'web', 'desktop']),
  body('deviceType').optional({ nullable: true, checkFalsy: true }).trim(),
  body('userAgent').optional({ nullable: true, checkFalsy: true }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { endpoint, keys, platform, deviceType, userAgent } = req.body;

    // Check if subscription already exists
    let subscription = await PushSubscription.findOne({
      user: req.user._id,
      endpoint
    });

    if (subscription) {
      // Update existing subscription
      subscription.keys = keys;
      subscription.platform = platform || subscription.platform;
      subscription.deviceType = deviceType || subscription.deviceType;
      subscription.userAgent = userAgent || subscription.userAgent;
      subscription.active = true;
      subscription.lastUsed = new Date();
      await subscription.save();
    } else {
      // Create new subscription
      subscription = new PushSubscription({
        user: req.user._id,
        endpoint,
        keys,
        platform: platform || 'web',
        deviceType: deviceType || 'unknown',
        userAgent: userAgent || req.headers['user-agent'],
        active: true
      });
      await subscription.save();
    }

    res.json({
      message: 'Subscribed to push notifications successfully',
      subscription
    });
  } catch (error) {
    console.error('Subscribe error:', error);
    res.status(500).json({ message: 'Server error subscribing to notifications' });
  }
});

// Unsubscribe from push notifications
router.post('/unsubscribe', auth, [
  body('endpoint').isURL().withMessage('Valid endpoint is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { endpoint } = req.body;

    const subscription = await PushSubscription.findOneAndUpdate(
      {
        user: req.user._id,
        endpoint
      },
      { active: false },
      { new: true }
    );

    if (!subscription) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    res.json({
      message: 'Unsubscribed from push notifications successfully'
    });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({ message: 'Server error unsubscribing from notifications' });
  }
});

// Get user's active subscriptions
router.get('/subscriptions', auth, async (req, res) => {
  try {
    const subscriptions = await PushSubscription.getActiveSubscriptions(req.user._id);
    res.json({ subscriptions });
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ message: 'Server error getting subscriptions' });
  }
});

// Send test notification (for debugging)
router.post('/test', auth, async (req, res) => {
  try {
    const subscriptions = await PushSubscription.getActiveSubscriptions(req.user._id);

    if (subscriptions.length === 0) {
      return res.status(400).json({ message: 'No active subscriptions found' });
    }

    const payload = {
      notification: {
        title: 'Test Notification',
        body: 'This is a test notification from HeartSense',
        icon: '/icon-192x192.png',
        vibrate: [100, 50, 100]
      }
    };

    const results = await Promise.allSettled(
      subscriptions.map(sub => sendPushNotification(sub, payload))
    );

    const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
    const failed = results.length - successful;

    res.json({
      message: 'Test notification sent',
      successful,
      failed,
      total: results.length
    });
  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ message: 'Server error sending test notification' });
  }
});

module.exports = router;
