import React, { useState, useEffect } from 'react';
import { Bell, BellOff, AlertCircle, CheckCircle } from 'lucide-react';
import { pushAPI } from '../services/api';

const PushNotificationSubscription = () => {
  const [subscription, setSubscription] = useState(null);
  const [publicKey, setPublicKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    checkPushSupport();
  }, []);

  const checkPushSupport = async () => {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setSupported(false);
        setLoading(false);
        return;
      }

      setSupported(true);
      
      // Get public VAPID key
      const response = await pushAPI.getVapidPublicKey();
      setPublicKey(response.data.publicKey);

      // Check if already subscribed
      const subscriptionsResponse = await pushAPI.getSubscriptions();
      if (subscriptionsResponse.data.subscriptions.length > 0) {
        setSubscription(subscriptionsResponse.data.subscriptions[0]);
      }

      setLoading(false);
    } catch (err) {
      console.error('Push support check error:', err);
      setError('Failed to check push notification support');
      setLoading(false);
    }
  };

  const subscribeToPush = async () => {
    try {
      if (!publicKey) {
        setError('Public key not available');
        return;
      }

      // Request notification permission
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setError('Notification permission denied');
        return;
      }

      // Register service worker
      const registration = await navigator.serviceWorker.register('/sw.js');
      
      // Subscribe to push
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: publicKey
      });

      // Send subscription to backend
      const subscriptionData = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.toJSON().keys.p256dh,
          auth: subscription.toJSON().keys.auth
        },
        platform: 'web',
        deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
        userAgent: navigator.userAgent
      };

      await pushAPI.subscribe(subscriptionData);
      setSubscription(subscriptionData);
      setError(null);
    } catch (err) {
      console.error('Subscribe error:', err);
      setError('Failed to subscribe to push notifications');
    }
  };

  const unsubscribeFromPush = async () => {
    try {
      if (!subscription) return;

      await pushAPI.unsubscribe(subscription.endpoint);
      setSubscription(null);
      setError(null);
    } catch (err) {
      console.error('Unsubscribe error:', err);
      setError('Failed to unsubscribe from push notifications');
    }
  };

  const sendTestNotification = async () => {
    try {
      await pushAPI.sendTest();
      alert('Test notification sent! Check your notifications.');
    } catch (err) {
      console.error('Test notification error:', err);
      setError('Failed to send test notification');
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-content">
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!supported) {
    return (
      <div className="card bg-yellow-50 border-yellow-200">
        <div className="card-content">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-gray-900">
                Push Notifications Not Supported
              </h3>
              <p className="mt-1 text-sm text-gray-600">
                Your browser does not support push notifications. Please use a modern browser like Chrome, Firefox, or Edge.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Push Notifications</h3>
        <p className="card-description">
          Receive alerts for SOS, medications, and weather
        </p>
      </div>
      <div className="card-content">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            {subscription ? (
              <div className="p-2 bg-green-100 rounded-full">
                <Bell className="h-5 w-5 text-green-600" />
              </div>
            ) : (
              <div className="p-2 bg-gray-100 rounded-full">
                <BellOff className="h-5 w-5 text-gray-600" />
              </div>
            )}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">
                {subscription ? 'Notifications Enabled' : 'Notifications Disabled'}
              </p>
              <p className="text-xs text-gray-600">
                {subscription ? 'You will receive alerts' : 'Enable to receive alerts'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="space-y-2">
          {subscription ? (
            <>
              <button
                onClick={unsubscribeFromPush}
                className="w-full btn-secondary"
              >
                Disable Notifications
              </button>
              <button
                onClick={sendTestNotification}
                className="w-full btn-outline"
              >
                Send Test Notification
              </button>
            </>
          ) : (
            <button
              onClick={subscribeToPush}
              className="w-full btn-primary"
            >
              Enable Notifications
            </button>
          )}
        </div>

        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-800">
            <strong>Note:</strong> You'll receive notifications for:
          </p>
          <ul className="mt-1 text-xs text-blue-700 list-disc list-inside">
            <li>SOS emergency alerts</li>
            <li>Medication reminders</li>
            <li>Weather alerts</li>
            <li>Weekly health reports</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PushNotificationSubscription;
