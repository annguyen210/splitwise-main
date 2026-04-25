const webpush = require('web-push');

// Initialize Web Push with VAPID keys
// In production, these should be stored in environment variables
const publicVapidKey = process.env.VAPID_PUBLIC_KEY || 'BCp8cT8X5qJ7Z9yK2mN4p6r8s0t2u4v6w8x0y2z4A6B8C0D2E4F6G8H0I2J4K6L8M0N2O4P6Q8R0S2T4U6V8W0X2Y4Z6';
const privateVapidKey = process.env.VAPID_PRIVATE_KEY || 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6';

webpush.setVapidDetails(
  'mailto:contact@heartsense.com',
  publicVapidKey,
  privateVapidKey
);

// Get public VAPID key for frontend subscription
function getPublicVapidKey() {
  return publicVapidKey;
}

// Send push notification to a subscription
async function sendPushNotification(subscription, payload) {
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return { success: true };
  } catch (error) {
    console.error('Push notification error:', error);
    // If subscription is invalid/expired, return error
    if (error.statusCode === 410 || error.statusCode === 404) {
      return { success: false, expired: true };
    }
    return { success: false, error: error.message };
  }
}

// Send push notification to multiple subscriptions
async function sendPushNotificationToMultiple(subscriptions, payload) {
  const results = await Promise.allSettled(
    subscriptions.map(sub => sendPushNotification(sub, payload))
  );

  const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
  const failed = results.length - successful;

  return { successful, failed, total: results.length };
}

// Send SOS alert notification
async function sendSOSAlert(subscriptions, alertData) {
  const payload = {
    notification: {
      title: '🚨 SOS Alert Triggered',
      body: `Emergency alert from ${alertData.userName}. Please check immediately!`,
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      vibrate: [200, 100, 200],
      data: {
        type: 'sos',
        alertId: alertData.alertId,
        urgency: 'high'
      },
      actions: [
        {
          action: 'view',
          title: 'View Details',
          icon: '/icon-192x192.png'
        }
      ]
    }
  };

  return sendPushNotificationToMultiple(subscriptions, payload);
}

// Send medication reminder notification
async function sendMedicationReminder(subscription, reminderData) {
  const payload = {
    notification: {
      title: '💊 Medication Reminder',
      body: `Time to take ${reminderData.medicationName} - ${reminderData.dosage}`,
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      vibrate: [100, 50, 100],
      data: {
        type: 'medication',
        reminderId: reminderData.reminderId,
        medicationName: reminderData.medicationName
      },
      actions: [
        {
          action: 'take',
          title: 'Mark as Taken',
          icon: '/icon-192x192.png'
        },
        {
          action: 'snooze',
          title: 'Snooze 10 min',
          icon: '/icon-192x192.png'
        }
      ]
    }
  };

  return sendPushNotification(subscription, payload);
}

// Send weather alert notification
async function sendWeatherAlert(subscription, weatherData) {
  const payload = {
    notification: {
      title: '🌡️ Weather Alert',
      body: `Temperature drop detected (${weatherData.temperatureDrop}°C). Take care of your heart health!`,
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      vibrate: [100, 50, 100],
      data: {
        type: 'weather',
        temperature: weatherData.temperature,
        temperatureDrop: weatherData.temperatureDrop
      }
    }
  };

  return sendPushNotification(subscription, payload);
}

// Send weekly report notification
async function sendWeeklyReportNotification(subscription, reportData) {
  const payload = {
    notification: {
      title: '📊 Weekly Health Report Ready',
      body: `Your weekly heart health report is ready for ${reportData.weekEnding}`,
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      vibrate: [100, 50, 100],
      data: {
        type: 'report',
        weekEnding: reportData.weekEnding,
        reportUrl: reportData.reportUrl
      },
      actions: [
        {
          action: 'view',
          title: 'View Report',
          icon: '/icon-192x192.png'
        },
        {
          action: 'download',
          title: 'Download PDF',
          icon: '/icon-192x192.png'
        }
      ]
    }
  };

  return sendPushNotification(subscription, payload);
}

module.exports = {
  getPublicVapidKey,
  sendPushNotification,
  sendPushNotificationToMultiple,
  sendSOSAlert,
  sendMedicationReminder,
  sendWeatherAlert,
  sendWeeklyReportNotification
};
