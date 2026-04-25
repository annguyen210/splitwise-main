const PDFDocument = require('pdfkit');
const HeartRateMeasurement = require('../models/HeartRateMeasurement');
const SymptomJournal = require('../models/SymptomJournal');

class PDFService {
  async generateWeeklyReport(userId, startDate, endDate) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));

        // Get user data
        const User = require('../models/User');
        const user = await User.findById(userId);
        
        // Get measurements for the period
        const measurements = await HeartRateMeasurement.find({
          user: userId,
          measurementDate: { $gte: startDate, $lte: endDate }
        }).sort({ measurementDate: 1 });

        // Get symptom journals for the period
        const symptoms = await SymptomJournal.find({
          user: userId,
          createdAt: { $gte: startDate, $lte: endDate }
        }).sort({ createdAt: 1 });

        // Calculate statistics
        const heartRates = measurements.map(m => m.heartRate);
        const avgHeartRate = heartRates.length > 0 
          ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length) 
          : 0;
        const minHeartRate = heartRates.length > 0 ? Math.min(...heartRates) : 0;
        const maxHeartRate = heartRates.length > 0 ? Math.max(...heartRates) : 0;

        // Header
        doc.fontSize(24).font('Helvetica-Bold').text('HeartSense Weekly Health Report', { align: 'center' });
        doc.moveDown();
        
        doc.fontSize(12).font('Helvetica').text(`Report Period: ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`, { align: 'center' });
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
        doc.moveDown();

        // Patient Information
        doc.fontSize(14).font('Helvetica-Bold').text('Patient Information');
        doc.moveDown(0.5);
        doc.fontSize(11).font('Helvetica');
        doc.text(`Name: ${user.firstName} ${user.lastName}`);
        doc.text(`Age: ${user.age}`);
        doc.text(`Gender: ${user.gender}`);
        doc.text(`Blood Type: ${user.bloodType}`);
        if (user.medicalHistory) {
          doc.text(`Medical History: ${user.medicalHistory}`);
        }
        doc.moveDown();

        // Heart Rate Statistics
        doc.fontSize(14).font('Helvetica-Bold').text('Heart Rate Statistics');
        doc.moveDown(0.5);
        doc.fontSize(11).font('Helvetica');
        doc.text(`Total Measurements: ${measurements.length}`);
        doc.text(`Average Heart Rate: ${avgHeartRate} BPM`);
        doc.text(`Minimum Heart Rate: ${minHeartRate} BPM`);
        doc.text(`Maximum Heart Rate: ${maxHeartRate} BPM`);
        doc.moveDown();

        // Heart Rate Table
        if (measurements.length > 0) {
          doc.fontSize(14).font('Helvetica-Bold').text('Heart Rate Measurements');
          doc.moveDown(0.5);
          
          const tableTop = doc.y;
          const headers = ['Date', 'Time', 'Heart Rate', 'Rhythm', 'Type'];
          const colWidths = [100, 80, 80, 100, 100];
          let rowHeight = 25;

          // Header row
          doc.fontSize(10).font('Helvetica-Bold');
          headers.forEach((header, i) => {
            doc.text(header, 50 + colWidths.slice(0, i).reduce((a, b) => a + b, 0), tableTop);
          });

          // Data rows
          doc.fontSize(10).font('Helvetica');
          measurements.slice(0, 20).forEach((measurement, i) => {
            const y = tableTop + rowHeight + (i * 20);
            const date = new Date(measurement.measurementDate);
            doc.text(date.toLocaleDateString(), 50, y);
            doc.text(date.toLocaleTimeString(), 150, y);
            doc.text(`${measurement.heartRate} BPM`, 230, y);
            doc.text(measurement.aiAnalysis?.rhythm || 'N/A', 310, y);
            doc.text(measurement.measurementType.replace('_', ' '), 410, y);
          });

          doc.moveDown(measurements.length > 20 ? (20 * 20) + 30 : (measurements.length * 20) + 30);
        }

        // Symptom Journal
        if (symptoms.length > 0) {
          doc.fontSize(14).font('Helvetica-Bold').text('Symptom Journal');
          doc.moveDown(0.5);
          
          symptoms.forEach((journal, i) => {
            const date = new Date(journal.createdAt);
            doc.fontSize(10).font('Helvetica-Bold').text(`${date.toLocaleDateString()} at ${date.toLocaleTimeString()}`);
            
            journal.symptoms.forEach(symptom => {
              doc.fontSize(10).font('Helvetica').text(`  • ${symptom.type} (${symptom.severity})`);
            });
            
            if (journal.notes) {
              doc.fontSize(10).font('Helvetica').text(`  Notes: ${journal.notes}`);
            }
            
            doc.moveDown(0.5);
          });
          doc.moveDown();
        }

        // AI Analysis Summary
        const afibCount = measurements.filter(m => m.aiAnalysis?.rhythm === 'afib').length;
        const irregularCount = measurements.filter(m => m.aiAnalysis?.rhythm === 'irregular').length;
        
        doc.fontSize(14).font('Helvetica-Bold').text('AI Analysis Summary');
        doc.moveDown(0.5);
        doc.fontSize(11).font('Helvetica');
        doc.text(`Normal Rhythm: ${measurements.length - afibCount - irregularCount} measurements`);
        doc.text(`Irregular Rhythm: ${irregularCount} measurements`);
        doc.text(`AFib Detected: ${afibCount} measurements`);
        doc.moveDown();

        // Stroke Risk Score
        const latestMeasurement = measurements[measurements.length - 1];
        if (latestMeasurement?.strokeRiskScore) {
          doc.fontSize(14).font('Helvetica-Bold').text('Latest Stroke Risk Score');
          doc.moveDown(0.5);
          doc.fontSize(11).font('Helvetica');
          doc.text(`Risk Score: ${latestMeasurement.strokeRiskScore}/100`);
          doc.moveDown();
        }

        // Footer
        doc.fontSize(10).font('Helvetica').text('Disclaimer: This report is for informational purposes only and should not replace professional medical advice.', { align: 'center' });
        doc.moveDown();
        doc.text('Generated by HeartSense - AI-Powered Heart Health Monitoring', { align: 'center' });

        doc.end();
      } catch (error) {
        console.error('PDF generation error:', error);
        reject(error);
      }
    });
  }
}

module.exports = new PDFService();
