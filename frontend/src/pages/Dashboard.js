import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'react-query';
import { measurementsAPI, sosAPI } from '../services/api';
import { Heart, Activity, AlertTriangle, Calendar, TrendingUp, Shield, Plus, LogOut, Wind, BookOpen, Pill, Cloud, Phone, MapPin, X, Bell } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import PushNotificationSubscription from '../components/PushNotificationSubscription';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [showSOSModal, setShowSOSModal] = useState(false);
  const [countdown, setCountdown] = useState(15);
  const [currentAlertId, setCurrentAlertId] = useState(null);

  const { data: stats, isLoading: statsLoading } = useQuery('stats', () => measurementsAPI.getStats({ days: 30 }));
  const { data: recentMeasurements, isLoading: measurementsLoading } = useQuery('recentMeasurements', () => measurementsAPI.getAll({ limit: 5 }));
  const { data: recentAlerts, isLoading: alertsLoading } = useQuery('recentAlerts', () => sosAPI.getAll({ limit: 5 }));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // SOS trigger mutation
  const triggerSOSMutation = useMutation(sosAPI.trigger, {
    onSuccess: (data) => {
      setCurrentAlertId(data._id);
      setShowSOSModal(true);
      setCountdown(15);
    },
    onError: (error) => {
      alert('Failed to trigger SOS: ' + error.message);
    }
  });

  // Cancel false alarm mutation
  const cancelFalseAlarmMutation = useMutation(sosAPI.cancelFalseAlarm, {
    onSuccess: () => {
      setShowSOSModal(false);
      setCountdown(15);
      setCurrentAlertId(null);
      alert('SOS cancelled successfully');
    },
    onError: (error) => {
      alert('Failed to cancel SOS: ' + error.message);
    }
  });

  // Countdown timer
  useEffect(() => {
    let timer;
    if (showSOSModal && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else if (countdown === 0 && showSOSModal) {
      // Auto-activate SOS after countdown
      setShowSOSModal(false);
      setCountdown(15);
      setCurrentAlertId(null);
      alert('SOS has been activated. Emergency contacts have been notified.');
    }
    return () => clearInterval(timer);
  }, [showSOSModal, countdown]);

  const handleSOSTrigger = () => {
    triggerSOSMutation.mutate({
      alertType: 'manual',
      triggerData: { reason: 'Manual SOS trigger' },
      location: {
        latitude: 0,
        longitude: 0
      }
    });
  };

  const handleCancelSOS = () => {
    if (currentAlertId) {
      cancelFalseAlarmMutation.mutate(currentAlertId);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <div className="h-10 w-10 rounded-full bg-red-600 flex items-center justify-center">
                <Heart className="h-6 w-6 text-white heartbeat" />
              </div>
              <h1 className="ml-3 text-xl font-semibold text-gray-900">HeartSense</h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/profile')}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                  <span className="text-red-600 text-sm font-medium">
                    {user?.firstName?.[0] || user?.username?.[0]}
                  </span>
                </div>
              </button>
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <LogOut className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.firstName}!
          </h2>
          <p className="text-gray-600 mt-1">
            Here's your heart health overview
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <div className="card-content">
              <div className="flex items-center">
                <div className="p-3 bg-red-100 rounded-full">
                  <Activity className="h-6 w-6 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Avg Heart Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {statsLoading ? '...' : `${stats?.data?.averageHeartRate || 0} BPM`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-content">
              <div className="flex items-center">
                <div className="p-3 bg-orange-100 rounded-full">
                  <AlertTriangle className="h-6 w-6 text-orange-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Stroke Risk</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {measurementsLoading ? '...' : `${recentMeasurements?.data?.measurements?.[0]?.strokeRiskScore || 0}/100`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-content">
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 rounded-full">
                  <Heart className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">AFib Status</p>
                  <p className={`text-2xl font-bold ${recentMeasurements?.data?.measurements?.[0]?.aiAnalysis?.afibProbability > 20 ? 'text-red-600' : 'text-green-600'
                    }`}>
                    {measurementsLoading ? '...' :
                      recentMeasurements?.data?.measurements?.[0]?.aiAnalysis?.afibProbability > 20 ? 'DETECTED' : 'NORMAL'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-content">
              <div className="flex items-center">
                <div className="p-3 bg-blue-100 rounded-full">
                  <TrendingUp className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Measurements</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {statsLoading ? '...' : stats?.data?.totalMeasurements || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <button
            onClick={() => navigate('/measurement')}
            className="card hover:shadow-lg transition-shadow text-left p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-red-600 rounded-full">
                  <Activity className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    New Measurement
                  </h3>
                  <p className="text-sm text-gray-600">
                    Start a heart rate measurement
                  </p>
                </div>
              </div>
              <Plus className="h-5 w-5 text-gray-400" />
            </div>
          </button>

          <button
            onClick={() => navigate('/breathing-coach')}
            className="card hover:shadow-lg transition-shadow text-left p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-purple-600 rounded-full">
                  <Wind className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Breathing Coach
                  </h3>
                  <p className="text-sm text-gray-600">
                    HRV training & relaxation
                  </p>
                </div>
              </div>
              <Wind className="h-5 w-5 text-gray-400" />
            </div>
          </button>

          <button
            onClick={handleSOSTrigger}
            disabled={triggerSOSMutation.isLoading}
            className="card hover:shadow-lg transition-shadow text-left p-6 border-red-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-red-600 rounded-full">
                  <AlertTriangle className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Emergency SOS
                  </h3>
                  <p className="text-sm text-gray-600">
                    Trigger emergency alert
                  </p>
                </div>
              </div>
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </button>

          <button
            onClick={() => window.open('tel:115', '_self')}
            className="card hover:shadow-lg transition-shadow text-left p-6 border-green-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-green-600 rounded-full">
                  <Phone className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Call 115
                  </h3>
                  <p className="text-sm text-gray-600">
                    Emergency medical services
                  </p>
                </div>
              </div>
              <Phone className="h-5 w-5 text-green-600" />
            </div>
          </button>

          <button
            onClick={() => window.open('https://www.google.com/maps/search/hospital+near+me', '_blank')}
            className="card hover:shadow-lg transition-shadow text-left p-6 border-blue-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-blue-600 rounded-full">
                  <MapPin className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Find Hospital
                  </h3>
                  <p className="text-sm text-gray-600">
                    Nearest hospital map
                  </p>
                </div>
              </div>
              <MapPin className="h-5 w-5 text-blue-600" />
            </div>
          </button>
        </div>

        {/* Additional Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <button
            onClick={() => navigate('/symptoms')}
            className="card hover:shadow-lg transition-shadow text-left p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-blue-100 rounded-full">
                  <BookOpen className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Symptom Journal
                  </h3>
                  <p className="text-sm text-gray-600">
                    Track your symptoms
                  </p>
                </div>
              </div>
              <Plus className="h-5 w-5 text-gray-400" />
            </div>
          </button>

          <button
            onClick={() => navigate('/medications')}
            className="card hover:shadow-lg transition-shadow text-left p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-green-100 rounded-full">
                  <Pill className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Medication Reminders
                  </h3>
                  <p className="text-sm text-gray-600">
                    Manage your medications
                  </p>
                </div>
              </div>
              <Plus className="h-5 w-5 text-gray-400" />
            </div>
          </button>

          <button
            onClick={() => navigate('/weather')}
            className="card hover:shadow-lg transition-shadow text-left p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-3 bg-yellow-100 rounded-full">
                  <Cloud className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Weather Alerts
                  </h3>
                  <p className="text-sm text-gray-600">
                    Temperature warnings
                  </p>
                </div>
              </div>
              <Cloud className="h-5 w-5 text-gray-400" />
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Measurements */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">Recent Measurements</h3>
                  <p className="card-description">Your latest heart rate readings</p>
                </div>
                <button
                  onClick={() => navigate('/measurement')}
                  className="btn-outline text-sm"
                >
                  Add New
                </button>
              </div>
            </div>
            <div className="card-content">
              {measurementsLoading ? (
                <div className="text-center py-8">Loading...</div>
              ) : recentMeasurements?.data?.measurements?.length > 0 ? (
                <div className="space-y-3">
                  {recentMeasurements.data.measurements.map((measurement) => (
                    <div key={measurement._id} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">
                            {measurement.measurementType === 'finger_ppg' ? 'Finger PPG' :
                              measurement.measurementType === 'face_ppg' ? 'Face PPG' :
                                'Chest Auscultation'}
                          </p>
                          <p className="text-sm text-gray-600">
                            {new Date(measurement.measurementDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900">{measurement.heartRate} BPM</p>
                          <p className="text-xs text-gray-500">{measurement.quality}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No measurements yet</p>
                  <button
                    onClick={() => navigate('/measurement')}
                    className="btn-primary"
                  >
                    Start First Measurement
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Recent Alerts */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="card-title">Recent Alerts</h3>
                  <p className="card-description">Emergency alert history</p>
                </div>
              </div>
            </div>
            <div className="card-content">
              {alertsLoading ? (
                <div className="text-center py-8">Loading...</div>
              ) : recentAlerts?.data?.alerts?.length > 0 ? (
                <div className="space-y-3">
                  {recentAlerts.data.alerts.map((alert) => (
                    <div key={alert._id} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">
                            {alert.alertType === 'manual' ? 'Manual SOS' :
                              alert.alertType === 'heart_rate_anomaly' ? 'Heart Rate Anomaly' :
                                'System Alert'}
                          </p>
                          <p className="text-sm text-gray-600">
                            {new Date(alert.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-medium ${alert.status === 'resolved' ? 'bg-green-100 text-green-800' :
                          alert.status === 'acknowledged' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                          {alert.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No emergency alerts</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Info */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card bg-blue-50 border-blue-200">
            <div className="card-content">
              <div className="flex items-start">
                <Calendar className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-gray-900">
                    Heart-Print Status
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    {user?.heartPrintComplete
                      ? 'Your baseline heart rhythm has been established. AI anomaly detection is active.'
                      : 'Complete the Heart-Print training to enable AI-powered anomaly detection.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <PushNotificationSubscription />
        </div>
      </div>

      {/* False Alarm Cancellation Modal */}
      {showSOSModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 animate-pulse">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      SOS Alert Triggered
                    </h3>
                    <p className="text-sm text-gray-600">
                      Are you okay?
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowSOSModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="h-5 w-5 text-gray-600" />
                </button>
              </div>

              <div className="text-center mb-6">
                <div className="text-6xl font-bold text-red-600 mb-2">
                  {countdown}
                </div>
                <p className="text-sm text-gray-600">
                  seconds until automatic activation
                </p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleCancelSOS}
                  disabled={cancelFalseAlarmMutation.isLoading}
                  className="w-full btn-primary bg-green-600 hover:bg-green-700"
                >
                  {cancelFalseAlarmMutation.isLoading ? 'Cancelling...' : 'I\'m OK - Cancel SOS'}
                </button>
                <p className="text-xs text-center text-gray-500">
                  Emergency contacts will be notified in {countdown} seconds
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
