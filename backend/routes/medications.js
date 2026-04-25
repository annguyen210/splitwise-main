const express = require('express');
const { body, validationResult } = require('express-validator');
const MedicationReminder = require('../models/MedicationReminder');
const auth = require('../middleware/auth');

const router = express.Router();

// Create a new medication reminder
router.post('/', auth, [
  body('name').trim().notEmpty().withMessage('Medication name is required'),
  body('dosage').trim().notEmpty().withMessage('Dosage is required'),
  body('frequency').isIn(['once_daily', 'twice_daily', 'three_times_daily', 'four_times_daily', 'as_needed', 'weekly']).withMessage('Invalid frequency'),
  body('reminderTimes').isArray({ min: 1 }).withMessage('At least one reminder time is required'),
  body('platform').isIn(['mobile', 'web', 'desktop']).withMessage('Invalid platform'),
  body('startDate').optional({ nullable: true, checkFalsy: true }).isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, dosage, frequency, reminderTimes, daysOfWeek, startDate, notes, platform, ocrData } = req.body;

    const reminder = new MedicationReminder({
      user: req.user._id,
      name,
      dosage,
      frequency,
      reminderTimes,
      daysOfWeek,
      startDate: startDate || new Date(),
      notes,
      platform,
      ocrData,
      synced: true
    });

    await reminder.save();

    res.status(201).json({
      message: 'Medication reminder created successfully',
      reminder
    });
  } catch (error) {
    console.error('Create medication reminder error:', error);
    res.status(500).json({ message: 'Server error creating medication reminder' });
  }
});

// Get user's medication reminders
router.get('/', auth, async (req, res) => {
  try {
    const { active, frequency } = req.query;

    const query = { user: req.user._id };

    if (active !== undefined) {
      query.isActive = active === 'true';
    }

    if (frequency) {
      query.frequency = frequency;
    }

    const reminders = await MedicationReminder.find(query)
      .sort({ createdAt: -1 });

    res.json({ reminders });
  } catch (error) {
    console.error('Get medication reminders error:', error);
    res.status(500).json({ message: 'Server error getting medication reminders' });
  }
});

// Get a specific medication reminder
router.get('/:id', auth, async (req, res) => {
  try {
    const reminder = await MedicationReminder.findById(req.params.id);

    if (!reminder) {
      return res.status(404).json({ message: 'Medication reminder not found' });
    }

    if (reminder.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ reminder });
  } catch (error) {
    console.error('Get medication reminder error:', error);
    res.status(500).json({ message: 'Server error getting medication reminder' });
  }
});

// Update medication reminder
router.put('/:id', auth, [
  body('name').optional().trim().notEmpty(),
  body('dosage').optional().trim().notEmpty(),
  body('frequency').optional().isIn(['once_daily', 'twice_daily', 'three_times_daily', 'four_times_daily', 'as_needed', 'weekly'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const reminder = await MedicationReminder.findById(req.params.id);

    if (!reminder) {
      return res.status(404).json({ message: 'Medication reminder not found' });
    }

    if (reminder.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { name, dosage, frequency, reminderTimes, daysOfWeek, isActive, endDate, notes } = req.body;

    if (name) reminder.name = name;
    if (dosage) reminder.dosage = dosage;
    if (frequency) reminder.frequency = frequency;
    if (reminderTimes) reminder.reminderTimes = reminderTimes;
    if (daysOfWeek !== undefined) reminder.daysOfWeek = daysOfWeek;
    if (isActive !== undefined) reminder.isActive = isActive;
    if (endDate) reminder.endDate = endDate;
    if (notes !== undefined) reminder.notes = notes;

    await reminder.save();

    res.json({
      message: 'Medication reminder updated successfully',
      reminder
    });
  } catch (error) {
    console.error('Update medication reminder error:', error);
    res.status(500).json({ message: 'Server error updating medication reminder' });
  }
});

// Delete medication reminder
router.delete('/:id', auth, async (req, res) => {
  try {
    const reminder = await MedicationReminder.findById(req.params.id);

    if (!reminder) {
      return res.status(404).json({ message: 'Medication reminder not found' });
    }

    if (reminder.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await MedicationReminder.findByIdAndDelete(req.params.id);

    res.json({ message: 'Medication reminder deleted successfully' });
  } catch (error) {
    console.error('Delete medication reminder error:', error);
    res.status(500).json({ message: 'Server error deleting medication reminder' });
  }
});

// Mark medication as taken
router.post('/:id/taken', auth, async (req, res) => {
  try {
    const reminder = await MedicationReminder.findById(req.params.id);

    if (!reminder) {
      return res.status(404).json({ message: 'Medication reminder not found' });
    }

    if (reminder.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    reminder.takenCount += 1;
    reminder.lastNotificationSent = new Date();
    await reminder.save();

    res.json({
      message: 'Medication marked as taken',
      reminder
    });
  } catch (error) {
    console.error('Mark medication taken error:', error);
    res.status(500).json({ message: 'Server error marking medication as taken' });
  }
});

// Mark medication as missed
router.post('/:id/missed', auth, async (req, res) => {
  try {
    const reminder = await MedicationReminder.findById(req.params.id);

    if (!reminder) {
      return res.status(404).json({ message: 'Medication reminder not found' });
    }

    if (reminder.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    reminder.missedCount += 1;
    await reminder.save();

    res.json({
      message: 'Medication marked as missed',
      reminder
    });
  } catch (error) {
    console.error('Mark medication missed error:', error);
    res.status(500).json({ message: 'Server error marking medication as missed' });
  }
});

module.exports = router;
