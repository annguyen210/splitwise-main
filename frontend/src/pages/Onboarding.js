import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../services/api';
import { Heart, CheckCircle, ArrowRight } from 'lucide-react';

const Onboarding = () => {
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const handleCompleteOnboarding = async () => {
    try {
      await authAPI.completeOnboarding();
      updateUser({ onboardingComplete: true });
      navigate('/guardian');
    } catch (error) {
      console.error('Error completing onboarding:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-red-600">
            <Heart className="h-8 w-8 text-white heartbeat" />
          </div>
          <h1 className="mt-6 text-3xl font-bold text-gray-900">
            Welcome to HeartSense
          </h1>
          <p className="mt-2 text-gray-600">
            Your AI-powered heart health monitoring journey
          </p>
        </div>

        <div className="space-y-6">
          {/* Step 1: Registration Complete */}
          <div className="card">
            <div className="card-content">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Account Created
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Your account has been created successfully with your medical information.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Guardian Setup */}
          <div className="card">
            <div className="card-content">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                    <span className="text-blue-600 font-semibold">2</span>
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Set Up Guardian Contact
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Add a trusted contact who will receive emergency alerts if your heart rate shows abnormalities.
                    This activates the "Green Corridor" SOS feature.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Heart-Print Training */}
          <div className="card">
            <div className="card-content">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <span className="text-purple-600 font-semibold">3</span>
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Complete Heart-Print Training
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Perform 3 baseline heart rate measurements while your body is at rest. 
                    This helps our AI learn your normal heart rhythm for accurate anomaly detection.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Step 4: Start Monitoring */}
          <div className="card">
            <div className="card-content">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                    <Heart className="h-6 w-6 text-red-600" />
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Start Heart Monitoring
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Once setup is complete, you can start monitoring your heart health using:
                    <br />
                    • Finger PPG (place finger on camera)
                    <br />
                    • Face PPG (look into front camera)
                    <br />
                    • Chest auscultation (phone on chest)
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleCompleteOnboarding}
              className="btn-primary inline-flex items-center px-6 py-3"
            >
              Continue to Guardian Setup
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
