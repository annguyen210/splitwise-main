const express = require('express');
const auth = require('../middleware/auth');
const pdfService = require('../services/pdfService');

const router = express.Router();

// Generate weekly PDF report
router.get('/weekly', auth, async (req, res) => {
  try {
    const { weeks = 1 } = req.query;
    
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (weeks * 7));

    const pdfBuffer = await pdfService.generateWeeklyReport(req.user._id, startDate, endDate);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=heartsense-weekly-report-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ message: 'Server error generating report' });
  }
});

// Generate custom date range PDF report
router.get('/custom', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ 
        message: 'Start date and end date are required' 
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ 
        message: 'Invalid date format' 
      });
    }

    const pdfBuffer = await pdfService.generateWeeklyReport(req.user._id, start, end);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=heartsense-report-${startDate}-to-${endDate}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Generate custom report error:', error);
    res.status(500).json({ message: 'Server error generating report' });
  }
});

module.exports = router;
