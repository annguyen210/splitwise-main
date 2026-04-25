const express = require('express');
const { body, validationResult } = require('express-validator');
const HeartRateMeasurement = require('../models/HeartRateMeasurement');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { analyzePPGData } = require('../services/aiProcessor');

const router = express.Router();

// Create a heart rate measurement
router.post('/', auth, [
  body('measurementType').isIn(['finger_ppg', 'face_ppg', 'chest_auscultation', 'baseline_training']).withMessage('Valid measurement type is required'),
  body('heartRate').isNumeric().isFloat({ min: 30, max: 250 }).withMessage('Valid heart rate is required'),
  body('rawPpgData').isArray().withMessage('Raw PPG data must be an array'),
  body('conditions').optional({ nullable: true, checkFalsy: true }).isObject(),
  body('deviceInfo').optional({ nullable: true, checkFalsy: true }).isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      measurementType,
      heartRate,
      rawPpgData,
      conditions = {},
      deviceInfo = {},
      isBaseline = false,
      heartSoundData
    } = req.body;

    // Get user's baseline measurements if this is not a baseline measurement
    let baselineMeasurements = [];
    if (!isBaseline) {
      const user = await User.findById(req.user._id).populate('heartPrintMeasurements');
      baselineMeasurements = user.heartPrintMeasurements || [];
    }

    // AI Analysis
    const aiAnalysis = await analyzePPGData({
      rawPpgData,
      heartRate,
      baselineMeasurements,
      measurementType
    });

    // Create measurement
    const measurement = new HeartRateMeasurement({
      user: req.user._id,
      measurementType,
      heartRate,
      rawPpgData,
      conditions: {
        brightness: conditions.brightness || 50,
        handPosition: conditions.handPosition || 'optimal',
        flashUsed: conditions.flashUsed || false,
        duration: conditions.duration || 60
      },
      aiAnalysis,
      heartSoundData,
      isBaseline,
      quality: calculateMeasurementQuality(conditions, aiAnalysis),
      deviceInfo
    });

    await measurement.save();

    // If this is a baseline measurement, add to user's heart print
    if (isBaseline) {
      const user = await User.findById(req.user._id);
      if (!user.heartPrintMeasurements) {
        user.heartPrintMeasurements = [];
      }
      user.heartPrintMeasurements.push(measurement._id);

      // Check if user has completed 3 baseline measurements
      if (user.heartPrintMeasurements.length >= 3) {
        user.heartPrintComplete = true;
      }

      await user.save();
    }

    // Check for anomalies and trigger SOS if needed
    if (aiAnalysis.rhythm !== 'normal' && aiAnalysis.confidence > 70) {
      // Trigger SOS alert
      const { triggerSOS } = require('../services/sosService');
      await triggerSOS(req.user._id, {
        alertType: 'heart_rate_anomaly',
        triggerData: {
          heartRate,
          baselineDeviation: aiAnalysis.baselineDeviation,
          rhythm: aiAnalysis.rhythm,
          measurementId: measurement._id
        }
      });
    }

    res.status(201).json({
      measurement: {
        id: measurement._id,
        heartRate: measurement.heartRate,
        measurementType: measurement.measurementType,
        aiAnalysis: measurement.aiAnalysis,
        quality: measurement.quality,
        measurementDate: measurement.measurementDate
      }
    });
  } catch (error) {
    console.error('Create measurement error:', error);
    res.status(500).json({ message: 'Server error creating measurement' });
  }
});

// Get user's measurements
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, type, startDate, endDate } = req.query;

    const query = { user: req.user._id };

    if (type) {
      query.measurementType = type;
    }

    if (startDate || endDate) {
      query.measurementDate = {};
      if (startDate) query.measurementDate.$gte = new Date(startDate);
      if (endDate) query.measurementDate.$lte = new Date(endDate);
    }

    const measurements = await HeartRateMeasurement.find(query)
      .sort({ measurementDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await HeartRateMeasurement.countDocuments(query);

    res.json({
      measurements,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get measurements error:', error);
    res.status(500).json({ message: 'Server error getting measurements' });
  }
});

// Get measurement by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const measurement = await HeartRateMeasurement.findById(req.params.id);

    if (!measurement) {
      return res.status(404).json({ message: 'Measurement not found' });
    }

    // Check if user owns the measurement
    if (measurement.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ measurement });
  } catch (error) {
    console.error('Get measurement error:', error);
    res.status(500).json({ message: 'Server error getting measurement' });
  }
});

// Get measurement statistics
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const measurements = await HeartRateMeasurement.find({
      user: req.user._id,
      measurementDate: { $gte: startDate },
      isBaseline: false
    });

    if (measurements.length === 0) {
      return res.json({
        averageHeartRate: 0,
        minHeartRate: 0,
        maxHeartRate: 0,
        totalMeasurements: 0,
        rhythmDistribution: {}
      });
    }

    const heartRates = measurements.map(m => m.heartRate);
    const averageHeartRate = heartRates.reduce((a, b) => a + b, 0) / heartRates.length;
    const minHeartRate = Math.min(...heartRates);
    const maxHeartRate = Math.max(...heartRates);

    const rhythmDistribution = measurements.reduce((acc, m) => {
      const rhythm = m.aiAnalysis?.rhythm || 'unknown';
      acc[rhythm] = (acc[rhythm] || 0) + 1;
      return acc;
    }, {});

    res.json({
      averageHeartRate: Math.round(averageHeartRate),
      minHeartRate,
      maxHeartRate,
      totalMeasurements: measurements.length,
      rhythmDistribution
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error getting statistics' });
  }
});

// Helper function to calculate measurement quality
function calculateMeasurementQuality(conditions, aiAnalysis) {
  let score = 100;

  if (conditions.handPosition === 'suboptimal') score -= 20;
  if (conditions.handPosition === 'poor') score -= 40;
  if (conditions.brightness < 30 || conditions.brightness > 80) score -= 15;
  if (!conditions.flashUsed) score -= 10;
  if (aiAnalysis.confidence < 50) score -= 20;
  if (aiAnalysis.confidence < 30) score -= 20;

  if (score >= 80) return 'excellent';
  if (score >= 60) return 'good';
  if (score >= 40) return 'fair';
  return 'poor';
}

module.exports = router;
