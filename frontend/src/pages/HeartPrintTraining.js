import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { measurementsAPI } from '../services/api';
import { Brain, CheckCircle, Activity, ArrowRight } from 'lucide-react';

const HeartPrintTraining = () => {
  const [completedMeasurements, setCompletedMeasurements] = useState(0);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [currentHeartRate, setCurrentHeartRate] = useState(0);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { updateUser, user } = useAuth();

  const startMeasurement = async () => {
    setIsMeasuring(true);
    setError('');
    
    // Simulate measurement - in real app, this would use camera
    let elapsed = 0;
    const interval = setInterval(() => {
      elapsed += 1;
      setCurrentHeartRate(60 + Math.floor(Math.random() * 40)); // Simulated HR
      
      if (elapsed >= 60) {
        clearInterval(interval);
        completeMeasurement();
      }
    }, 1000);
  };

  const completeMeasurement = async () => {
    try {
      await measurementsAPI.create({
        measurementType: 'baseline_training',
        heartRate: currentHeartRate,
        rawPpgData: generateMockPPGData(),
        conditions: {
          brightness: 75,
          handPosition: 'optimal',
          flashUsed: true,
          duration: 60
        },
        isBaseline: true,
        deviceInfo: {
          deviceType: 'web',
          browser: navigator.userAgent
        }
      });

      const newCount = completedMeasurements + 1;
      setCompletedMeasurements(newCount);
      setIsMeasuring(false);
      setCurrentHeartRate(0);

      if (newCount >= 3) {
        updateUser({ heartPrintComplete: true });
        navigate('/dashboard');
      }
    } catch (err) {
      setError('Failed to save measurement');
      setIsMeasuring(false);
    }
  };

  const generateMockPPGData = () => {
    const data = [];
    for (let i = 0; i < 60; i++) {
      data.push({
        timestamp: Date.now() + i * 1000,
        value: 100 + Math.random() * 50
      });
    }
    return data;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-purple-600">
            <Brain className="h-8 w-8 text-white" />
          </div>
          <h1 className="mt-6 text-3xl font-bold text-gray-900">
            Heart-Print Training
          </h1>
          <p className="mt-2 text-gray-600">
            Complete 3 baseline measurements to train our AI
          </p>
        </div>

        <div className="card mb-8">
          <div className="card-content">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Training Progress
              </h3>
              <span className="text-sm font-medium text-purple-600">
                {completedMeasurements}/3 measurements
              </span>
            </div>
            
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${(completedMeasurements / 3) * 100}%` }}
              />
            </div>

            <div className="mt-6 grid grid-cols-3 gap-4">
              {[1, 2, 3].map((num) => (
                <div 
                  key={num}
                  className={`p-4 rounded-lg border-2 ${
                    completedMeasurements >= num 
                      ? 'border-green-500 bg-green-50' 
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-center">
                    {completedMeasurements >= num ? (
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    ) : (
                      <span className="text-2xl font-bold text-gray-400">{num}</span>
                    )}
                  </div>
                  <p className="text-center text-sm mt-2 text-gray-600">
                    Measurement {num}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {completedMeasurements < 3 && (
          <div className="card">
            <div className="card-content">
              <div className="text-center mb-6">
                <Activity className="h-12 w-12 text-red-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Baseline Measurement {completedMeasurements + 1}
                </h3>
                <p className="text-sm text-gray-600">
                  Ensure you are in a relaxed state, sitting comfortably, 
                  and have been at rest for at least 5 minutes before starting.
                </p>
              </div>

              {isMeasuring ? (
                <div className="text-center">
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">Measuring...</p>
                    <div className="text-5xl font-bold text-red-600">
                      {currentHeartRate}
                    </div>
                    <p className="text-sm text-gray-600 mt-2">BPM</p>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-red-600 h-2 rounded-full animate-pulse" style={{ width: '50%' }} />
                  </div>
                </div>
              ) : (
                <button
                  onClick={startMeasurement}
                  className="w-full btn-primary py-4 text-lg"
                >
                  Start Measurement
                </button>
              )}

              {error && (
                <div className="mt-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
                  {error}
                </div>
              )}
            </div>
          </div>
        )}

        {completedMeasurements >= 3 && (
          <div className="card bg-green-50 border-green-200">
            <div className="card-content text-center">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Training Complete!
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Your Heart-Print has been established. The AI can now detect 
                anomalies in your heart rhythm.
              </p>
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-primary inline-flex items-center"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4 ml-2" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeartPrintTraining;
