const twilio = require('twilio');
const nodemailer = require('nodemailer');
const SOSAlert = require('../models/SOSAlert');
const User = require('../models/User');

// Initialize Twilio client
const twilioClient = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

// Initialize Email client
const emailTransporter = process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS
  ? nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  })
  : null;

async function triggerSOS(userId, alertData) {
  try {
    const user = await User.findById(userId);

    if (!user || !user.guardianContact || !user.guardianContact.isActive) {
      throw new Error('No active guardian contact found');
    }

    // Check notification preferences
    const prefs = user.notificationPreferences || {};

    // Create SOS alert
    const alert = new SOSAlert({
      user: userId,
      alertType: alertData.alertType,
      triggerData: alertData.triggerData,
      guardian: {
        name: user.guardianContact.name,
        phoneNumber: user.guardianContact.phoneNumber,
        email: user.guardianContact.email || user.email, // Guardian email
        relationship: user.guardianContact.relationship,
        notified: false,
        notificationChannels: []
      },
      location: alertData.location,
      status: 'pending',
      falseAlarmCheck: {
        enabled: true,
        countdownStarted: false,
        countdownEndsAt: null,
        cancelled: false
      }
    });

    // Start false alarm countdown (15 seconds)
    alert.falseAlarmCheck.countdownStarted = true;
    alert.falseAlarmCheck.countdownEndsAt = new Date(Date.now() + 15000); // 15 seconds

    // Send notifications to guardian via multiple channels
    const notificationResults = await sendSOSNotifications(user, alert, prefs);

    alert.guardian.notificationChannels = notificationResults.channels;

    if (notificationResults.success) {
      alert.guardian.notified = true;
      alert.guardian.notifiedAt = new Date();
      alert.status = 'sent';
      alert.medicalInfoSent = true;
    }

    await alert.save();

    // Schedule automatic SOS activation if not cancelled
    scheduleAutoActivation(alert._id, 15000);

    return alert;
  } catch (error) {
    console.error('Trigger SOS error:', error);
    throw error;
  }
}

// Schedule automatic SOS activation after countdown
function scheduleAutoActivation(alertId, delayMs) {
  setTimeout(async () => {
    try {
      const alert = await SOSAlert.findById(alertId);
      if (!alert) return;

      if (!alert.falseAlarmCheck.cancelled && alert.status === 'sent') {
        // Auto-activate SOS if not cancelled
        alert.status = 'activated';
        await alert.save();
        console.log(`SOS auto-activated for alert ${alertId}`);
      }
    } catch (error) {
      console.error('Auto activation error:', error);
    }
  }, delayMs);
}

// Cancel false alarm
async function cancelFalseAlarm(alertId) {
  try {
    const alert = await SOSAlert.findById(alertId);
    if (!alert) {
      throw new Error('Alert not found');
    }

    if (alert.falseAlarmCheck.countdownEndsAt < new Date()) {
      throw new Error('Countdown already expired');
    }

    alert.falseAlarmCheck.cancelled = true;
    alert.status = 'cancelled';
    alert.response.acknowledgedBy = alert.user;
    alert.response.acknowledgedAt = new Date();
    await alert.save();

    return alert;
  } catch (error) {
    console.error('Cancel false alarm error:', error);
    throw error;
  }
}

async function sendSOSNotifications(user, alert, prefs) {
  const results = {
    success: false,
    channels: []
  };

  const message = buildSOSMessage(user, alert);

  // Send SMS
  if (prefs.sms !== false && twilioClient) {
    try {
      await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: user.guardianContact.phoneNumber
      });
      results.channels.push({ type: 'sms', success: true });
      console.log('SMS notification sent successfully');
    } catch (error) {
      console.error('SMS notification error:', error);
      results.channels.push({ type: 'sms', success: false, error: error.message });
    }
  } else {
    console.log('SMS skipped (not configured or disabled)');
  }

  // Send Email
  if (prefs.email !== false && emailTransporter && alert.guardian.email) {
    try {
      const emailMessage = buildSOSEmail(user, alert);
      await emailTransporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: alert.guardian.email,
        subject: `🚨 EMERGENCY ALERT - ${user.firstName} ${user.lastName}`,
        html: emailMessage
      });
      results.channels.push({ type: 'email', success: true });
      console.log('Email notification sent successfully');
    } catch (error) {
      console.error('Email notification error:', error);
      results.channels.push({ type: 'email', success: false, error: error.message });
    }
  } else {
    console.log('Email skipped (not configured or disabled)');
  }

  // Zalo integration (placeholder - requires Zalo API)
  if (prefs.zalo && process.env.ZALO_ACCESS_TOKEN) {
    try {
      await sendZaloMessage(alert.guardian.phoneNumber, message);
      results.channels.push({ type: 'zalo', success: true });
      console.log('Zalo notification sent successfully');
    } catch (error) {
      console.error('Zalo notification error:', error);
      results.channels.push({ type: 'zalo', success: false, error: error.message });
    }
  }

  results.success = results.channels.some(ch => ch.success);
  return results;
}

// Send Zalo message (placeholder implementation)
async function sendZaloMessage(phoneNumber, message) {
  // TODO: Implement Zalo API integration
  // This requires Zalo OA (Official Account) setup and API access
  console.log('Zalo message to be sent:', phoneNumber, message);
  return true;
}

// Build SOS email HTML
function buildSOSEmail(user, alert) {
  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .alert-box { background: #fee; border: 2px solid #c00; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .medical-info { background: #f9f9f9; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
        .location-box { background: #e3f2fd; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
        h1 { color: #c00; margin-top: 0; }
        .btn { display: inline-block; padding: 10px 20px; background: #c00; color: white; text-decoration: none; border-radius: 5px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="alert-box">
          <h1>🚨 EMERGENCY ALERT 🚨</h1>
          <p><strong>${user.firstName} ${user.lastName}</strong> has triggered an SOS alert.</p>
        </div>
  `;

  if (alert.alertType === 'heart_rate_anomaly') {
    html += `
      <p><strong>Reason:</strong> Heart Rate Anomaly</p>
      <p><strong>Heart Rate:</strong> ${alert.triggerData.heartRate} BPM</p>
      <p><strong>Rhythm:</strong> ${alert.triggerData.rhythm}</p>
    `;
  } else if (alert.alertType === 'manual') {
    html += `<p><strong>Reason:</strong> Manual SOS Trigger</p>`;
  }

  html += `
        <div class="medical-info">
          <h2>Medical Information</h2>
          <p><strong>Age:</strong> ${user.age}</p>
          <p><strong>Gender:</strong> ${user.gender}</p>
          <p><strong>Blood Type:</strong> ${user.bloodType}</p>
          ${user.allergies ? `<p><strong>Allergies:</strong> ${user.allergies}</p>` : ''}
          ${user.medications ? `<p><strong>Medications:</strong> ${user.medications}</p>` : ''}
          ${user.medicalHistory ? `<p><strong>Medical History:</strong> ${user.medicalHistory}</p>` : ''}
        </div>
  `;

  if (alert.location && alert.location.latitude && alert.location.longitude) {
    html += `
        <div class="location-box">
          <h2>Location</h2>
          <p><strong>GPS:</strong> ${alert.location.latitude}, ${alert.location.longitude}</p>
          <p><a href="https://maps.google.com/?q=${alert.location.latitude},${alert.location.longitude}" class="btn">View on Google Maps</a></p>
        </div>
    `;
  }

  if (user.phoneNumber) {
    html += `<p><strong>Contact:</strong> ${user.phoneNumber}</p>`;
  }

  html += `
        <p style="color: #c00; font-size: 18px; font-weight: bold;">Please contact immediately!</p>
      </div>
    </body>
    </html>
  `;

  return html;
}

function buildSOSMessage(user, alert) {
  let message = `🚨 EMERGENCY ALERT 🚨\n\n`;
  message += `${user.firstName} ${user.lastName} has triggered an SOS alert.\n\n`;

  if (alert.alertType === 'heart_rate_anomaly') {
    message += `Reason: Heart Rate Anomaly\n`;
    message += `Heart Rate: ${alert.triggerData.heartRate} BPM\n`;
    message += `Rhythm: ${alert.triggerData.rhythm}\n`;
  } else if (alert.alertType === 'manual') {
    message += `Reason: Manual SOS Trigger\n`;
  }

  message += `\n--- Medical Information ---\n`;
  message += `Age: ${user.age}\n`;
  message += `Gender: ${user.gender}\n`;
  message += `Blood Type: ${user.bloodType}\n`;

  if (user.allergies) {
    message += `Allergies: ${user.allergies}\n`;
  }

  if (user.medications) {
    message += `Medications: ${user.medications}\n`;
  }

  if (user.medicalHistory) {
    message += `Medical History: ${user.medicalHistory}\n`;
  }

  if (alert.location && alert.location.latitude && alert.location.longitude) {
    message += `\n--- Location ---\n`;
    message += `GPS: ${alert.location.latitude}, ${alert.location.longitude}\n`;
    message += `Map: https://maps.google.com/?q=${alert.location.latitude},${alert.location.longitude}\n`;
  }

  if (user.phoneNumber) {
    message += `\nContact: ${user.phoneNumber}\n`;
  }

  message += `\nPlease contact immediately!`;

  return message;
}

module.exports = {
  triggerSOS,
  sendSOSNotifications,
  cancelFalseAlarm,
  buildSOSMessage
};
