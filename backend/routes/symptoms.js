const express = require('express');
const { body, validationResult } = require('express-validator');
const SymptomJournal = require('../models/SymptomJournal');
const auth = require('../middleware/auth');

const router = express.Router();

// Create a new symptom journal entry
router.post('/', auth, [
  body('symptoms').isArray().withMessage('Symptoms must be an array'),
  body('symptoms.*.type').isIn(['chest_pain', 'shortness_of_breath', 'dizziness', 'palpitations', 'fatigue', 'headache', 'nausea', 'other']).withMessage('Invalid symptom type'),
  body('symptoms.*.severity').optional({ nullable: true, checkFalsy: true }).isIn(['mild', 'moderate', 'severe']),
  body('platform').isIn(['mobile', 'web', 'desktop']).withMessage('Invalid platform'),
  body('notes').optional({ nullable: true, checkFalsy: true }).trim(),
  body('possibleTriggers').optional({ nullable: true, checkFalsy: true }).isArray(),
  body('location').optional({ nullable: true, checkFalsy: true }).isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { symptoms, notes, relatedMeasurement, heartRateAtTime, possibleTriggers, location, platform } = req.body;

    const journal = new SymptomJournal({
      user: req.user._id,
      symptoms,
      notes,
      relatedMeasurement,
      heartRateAtTime,
      possibleTriggers,
      location,
      platform,
      synced: true
    });

    await journal.save();

    res.status(201).json({
      message: 'Symptom journal entry created successfully',
      journal
    });
  } catch (error) {
    console.error('Create symptom journal error:', error);
    res.status(500).json({ message: 'Server error creating symptom journal' });
  }
});

// Get user's symptom journals
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, startDate, endDate, symptomType } = req.query;

    const query = { user: req.user._id };

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (symptomType) {
      query['symptoms.type'] = symptomType;
    }

    const journals = await SymptomJournal.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('relatedMeasurement', 'heartRate measurementDate aiAnalysis');

    const total = await SymptomJournal.countDocuments(query);

    res.json({
      journals,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get symptom journals error:', error);
    res.status(500).json({ message: 'Server error getting symptom journals' });
  }
});

// Get a specific symptom journal
router.get('/:id', auth, async (req, res) => {
  try {
    const journal = await SymptomJournal.findById(req.params.id)
      .populate('relatedMeasurement', 'heartRate measurementDate aiAnalysis strokeRiskScore');

    if (!journal) {
      return res.status(404).json({ message: 'Symptom journal not found' });
    }

    if (journal.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ journal });
  } catch (error) {
    console.error('Get symptom journal error:', error);
    res.status(500).json({ message: 'Server error getting symptom journal' });
  }
});

// Update symptom journal
router.put('/:id', auth, [
  body('symptoms').optional().isArray(),
  body('notes').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const journal = await SymptomJournal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ message: 'Symptom journal not found' });
    }

    if (journal.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { symptoms, notes, possibleTriggers } = req.body;

    if (symptoms) journal.symptoms = symptoms;
    if (notes !== undefined) journal.notes = notes;
    if (possibleTriggers !== undefined) journal.possibleTriggers = possibleTriggers;

    await journal.save();

    res.json({
      message: 'Symptom journal updated successfully',
      journal
    });
  } catch (error) {
    console.error('Update symptom journal error:', error);
    res.status(500).json({ message: 'Server error updating symptom journal' });
  }
});

// Delete symptom journal
router.delete('/:id', auth, async (req, res) => {
  try {
    const journal = await SymptomJournal.findById(req.params.id);

    if (!journal) {
      return res.status(404).json({ message: 'Symptom journal not found' });
    }

    if (journal.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await SymptomJournal.findByIdAndDelete(req.params.id);

    res.json({ message: 'Symptom journal deleted successfully' });
  } catch (error) {
    console.error('Delete symptom journal error:', error);
    res.status(500).json({ message: 'Server error deleting symptom journal' });
  }
});

// Get symptom statistics
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const journals = await SymptomJournal.find({
      user: req.user._id,
      createdAt: { $gte: startDate }
    });

    // Calculate statistics
    const symptomCounts = {};
    const severityCounts = { mild: 0, moderate: 0, severe: 0 };
    const triggerCounts = {};

    journals.forEach(journal => {
      journal.symptoms.forEach(symptom => {
        symptomCounts[symptom.type] = (symptomCounts[symptom.type] || 0) + 1;
        severityCounts[symptom.severity] = (severityCounts[symptom.severity] || 0) + 1;
      });

      journal.possibleTriggers.forEach(trigger => {
        triggerCounts[trigger] = (triggerCounts[trigger] || 0) + 1;
      });
    });

    res.json({
      totalEntries: journals.length,
      symptomCounts,
      severityCounts,
      triggerCounts,
      period: `${days} days`
    });
  } catch (error) {
    console.error('Get symptom statistics error:', error);
    res.status(500).json({ message: 'Server error getting symptom statistics' });
  }
});

module.exports = router;
