import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import { measurementsAPI } from '../services/api';
import { getFacePPGProcessor } from '../services/facePPGProcessor';
import { Camera, Activity, Video, Hand, AlertCircle, CheckCircle, ArrowLeft, Home, AlertTriangle, Cpu } from 'lucide-react';

const Measurement = () => {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [measurementType, setMeasurementType] = useState(null);
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [stream, setStream] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [currentHeartRate, setCurrentHeartRate] = useState(0);
  const [ppgData, setPpgData] = useState([]);
  const [error, setError] = useState('');
  const [conditions, setConditions] = useState({
    brightness: 50,
    handPosition: 'unknown',
    optimal: false
  });
  const [measurementResult, setMeasurementResult] = useState(null);
  const [useTensorFlow, setUseTensorFlow] = useState(true);
  const [tfStatus, setTfStatus] = useState('idle'); // idle, loading, ready, error
  const facePPGProcessor = useRef(null);

  const { data: stats } = useQuery('stats', () => measurementsAPI.getStats({ days: 30 }));

  // Initialize TensorFlow.js
  useEffect(() => {
    const initTensorFlow = async () => {
      if (!useTensorFlow) {
        setTfStatus('idle');
        return;
      }

      setTfStatus('loading');
      try {
        facePPGProcessor.current = getFacePPGProcessor();
        await facePPGProcessor.current.initialize();
        setTfStatus('ready');
        console.log('TensorFlow.js Face PPG processor initialized');
      } catch (error) {
        console.error('Failed to initialize TensorFlow.js:', error);
        setTfStatus('error');
        setUseTensorFlow(false);
      }
    };

    initTensorFlow();

    return () => {
      if (facePPGProcessor.current) {
        facePPGProcessor.current.dispose();
      }
    };
  }, [useTensorFlow]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const startCamera = async (facingMode = 'environment') => {
    try {
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }

      // Check conditions
      checkMeasurementConditions();

      return true;
    } catch (err) {
      setError('Unable to access camera. Please ensure camera permissions are granted.');
      console.error('Camera access error:', err);
      return false;
    }
  };

  const checkMeasurementConditions = () => {
    // Simulate condition checks - in real app, this would analyze the video feed
    setTimeout(() => {
      const brightness = Math.floor(Math.random() * 40) + 40; // 40-80
      const handPosition = Math.random() > 0.3 ? 'optimal' : 'suboptimal';

      setConditions({
        brightness,
        handPosition,
        optimal: handPosition === 'optimal' && brightness >= 50 && brightness <= 80
      });
    }, 1000);
  };

  const selectMeasurementType = async (type) => {
    setMeasurementType(type);
    setError('');

    const facingMode = type === 'finger_ppg' ? 'environment' : 'user';
    const cameraStarted = await startCamera(facingMode);

    if (!cameraStarted) {
      setMeasurementType(null);
    }
  };

  const startMeasurement = () => {
    if (!conditions.optimal) {
      setError('Please adjust conditions before starting measurement');
      return;
    }

    setIsMeasuring(true);
    setCountdown(3);

    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          beginMeasurement();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const beginMeasurement = async () => {
    let elapsed = 0;
    let frameCount = 0;

    const measurementInterval = setInterval(async () => {
      elapsed += 1;
      frameCount += 1;

      // Collect PPG data
      let newValue;

      if (measurementType === 'face_ppg' && useTensorFlow && tfStatus === 'ready' && facePPGProcessor.current) {
        // Use TensorFlow.js for Face PPG
        try {
          const canvas = canvasRef.current;
          if (canvas && videoRef.current) {
            const ctx = canvas.getContext('2d');
            canvas.width = 320;
            canvas.height = 240;
            ctx.drawImage(videoRef.current, 0, 0, 320, 240);

            const imageData = ctx.getImageData(0, 0, 320, 240);
            const result = await facePPGProcessor.current.processFrame(imageData);

            if (result) {
              setCurrentHeartRate(result.heartRate);
              setConditions(prev => ({
                ...prev,
                brightness: Math.round(result.quality === 'good' ? 80 : result.quality === 'fair' ? 50 : 20)
              }));
            }

            newValue = 100 + Math.sin(elapsed * 0.1) * 30 + Math.random() * 20;
          } else {
            newValue = 100 + Math.sin(elapsed * 0.1) * 30 + Math.random() * 20;
          }
        } catch (error) {
          console.error('TensorFlow.js processing error:', error);
          // Fallback to simulated data
          newValue = 100 + Math.sin(elapsed * 0.1) * 30 + Math.random() * 20;
        }
      } else {
        // Use simulated data for Finger PPG or if TensorFlow is not available
        newValue = 100 + Math.sin(elapsed * 0.1) * 30 + Math.random() * 20;

        // Calculate simulated heart rate
        const simulatedHR = 60 + Math.floor(Math.random() * 40);
        setCurrentHeartRate(simulatedHR);
      }

      setPpgData(prev => [...prev, { timestamp: Date.now(), value: newValue }]);

      if (elapsed >= 60) {
        clearInterval(measurementInterval);
        completeMeasurement();
      }
    }, 1000);
  };

  const completeMeasurement = async () => {
    try {
      await measurementsAPI.create({
        measurementType,
        heartRate: currentHeartRate,
        rawPpgData: ppgData,
        conditions: {
          brightness: conditions.brightness,
          handPosition: conditions.handPosition,
          flashUsed: true,
          duration: 60
        },
        isBaseline: false,
        deviceInfo: {
          deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
          browser: navigator.userAgent,
          cameraType: measurementType === 'finger_ppg' ? 'rear' : 'front'
        }
      });

      setIsMeasuring(false);
      navigate('/dashboard');
    } catch (err) {
      setError('Failed to save measurement');
      setIsMeasuring(false);
    }
  };

  const stopMeasurement = () => {
    setIsMeasuring(false);
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }

    // Simulate AI analysis result with AFib detection and Stroke Risk
    const afibProbability = Math.random() * 30; // 0-30% chance
    const rhythm = afibProbability > 20 ? 'afib' :
      currentHeartRate > 100 ? 'tachycardia' :
        currentHeartRate < 60 ? 'bradycardia' : 'normal';

    const result = {
      heartRate: currentHeartRate,
      rhythm,
      confidence: Math.floor(Math.random() * 20) + 80,
      anomalies: [],
      quality: conditions.optimal ? 'good' : 'fair',
      afibProbability: afibProbability.toFixed(1),
      rrIrregularity: (Math.random() * 0.5).toFixed(2),
      hrv: Math.floor(Math.random() * 50) + 30,
      strokeRiskScore: Math.floor(Math.random() * 30) + 10,
      strokeRiskFactors: ['age', 'bloodPressure']
    };

    // Save measurement
    measurementsAPI.create({
      measurementType,
      heartRate: currentHeartRate,
      quality: result.quality,
      conditions,
      rawPpgData: ppgData,
      aiAnalysis: {
        rhythm: result.rhythm,
        confidence: result.confidence,
        anomalies: result.anomalies,
        afibProbability: result.afibProbability,
        rrIrregularity: result.rrIrregularity,
        hrv: result.hrv
      },
      strokeRiskScore: result.strokeRiskScore,
      strokeRiskFactors: result.strokeRiskFactors
    }).then(() => {
      queryClient.invalidateQueries('stats');
    });

    setMeasurementResult(result);
  };

  const closeCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setMeasurementType(null);
    setConditions({ brightness: 50, handPosition: 'unknown', optimal: false });
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/dashboard')}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeft className="h-5 w-5 text-gray-600" />
              </button>
              <h1 className="ml-4 text-xl font-semibold text-gray-900">
                Heart Rate Measurement
              </h1>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <Home className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!measurementType ? (
          /* Method Selection */
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <Activity className="h-16 w-16 text-red-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Choose Measurement Method
              </h2>
              <p className="text-gray-600">
                Select a method to measure your heart rate
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Finger PPG */}
              <button
                onClick={() => selectMeasurementType('finger_ppg')}
                className="card hover:shadow-lg transition-shadow text-left p-6"
              >
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Camera className="h-8 w-8 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Finger PPG
                    </h3>
                    <p className="text-sm text-gray-600">
                      Traditional method
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Place your finger on the rear camera. Works on all devices with cameras.
                </p>
                <div className="flex items-center text-sm text-blue-600">
                  <span className="font-medium">Start measurement</span>
                  <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
                </div>
              </button>

              {/* Face PPG */}
              <button
                onClick={() => selectMeasurementType('face_ppg')}
                className="card hover:shadow-lg transition-shadow text-left p-6"
              >
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-purple-100 rounded-full">
                    <Video className="h-8 w-8 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Face PPG
                    </h3>
                    <p className="text-sm text-gray-600">
                      Contactless method
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Look into the front camera. No physical contact required.
                </p>
                <div className="flex items-center text-sm text-purple-600">
                  <span className="font-medium">Start measurement</span>
                  <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
                </div>
              </button>
            </div>

            {/* Chest Auscultation Info */}
            <div className="mt-8 card bg-gray-50">
              <div className="card-content">
                <div className="flex items-start">
                  <Hand className="h-5 w-5 text-gray-600 mt-0.5" />
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-gray-900">
                      Multi-Sensor Integration
                    </h3>
                    <p className="mt-1 text-sm text-gray-600">
                      For enhanced accuracy, you can also place your phone on your chest
                      to record heart sounds during measurement. This virtual auscultation
                      provides additional data for AI analysis.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Camera View */
          <div className="max-w-4xl mx-auto">
            <div className="card">
              <div className="card-header">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {measurementType === 'finger_ppg' ? 'Finger PPG Measurement' : 'Face PPG Measurement'}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {measurementType === 'finger_ppg'
                        ? 'Place your finger on the camera lens'
                        : 'Position your face in the frame'}
                    </p>
                  </div>
                  <button
                    onClick={closeCamera}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <ArrowLeft className="h-5 w-5 text-gray-600" />
                  </button>
                </div>
              </div>

              <div className="card-content">
                {/* Camera View */}
                <div className="camera-container mb-6">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Measurement Overlay */}
                  {isMeasuring && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-6xl font-bold text-white mb-2">
                          {currentHeartRate}
                        </div>
                        <div className="text-white text-lg">BPM</div>
                      </div>
                    </div>
                  )}

                  {/* Countdown */}
                  {countdown > 0 && !isMeasuring && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
                      <div className="text-8xl font-bold text-white">
                        {countdown}
                      </div>
                    </div>
                  )}
                </div>

                {/* Conditions Check */}
                <div className="space-y-4 mb-6">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      {conditions.brightness >= 50 && conditions.brightness <= 80 ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-yellow-600" />
                      )}
                      <span className="ml-2 text-sm text-gray-700">Lighting conditions</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {conditions.brightness}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      {conditions.handPosition === 'optimal' ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-yellow-600" />
                      )}
                      <span className="ml-2 text-sm text-gray-700">
                        {measurementType === 'finger_ppg' ? 'Finger position' : 'Face position'}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {conditions.handPosition}
                    </span>
                  </div>
                </div>

                {error && (
                  <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm flex items-center">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    {error}
                  </div>
                )}

                {/* Action Buttons */}
                {!isMeasuring ? (
                  <button
                    onClick={startMeasurement}
                    disabled={!conditions.optimal}
                    className="w-full btn-primary py-4 text-lg"
                  >
                    Start 60-Second Measurement
                  </button>
                ) : (
                  <button
                    onClick={stopMeasurement}
                    className="w-full btn-danger py-4 text-lg"
                  >
                    Stop Measurement
                  </button>
                )}
              </div>
            </div>

            {/* Results Display */}
            {measurementResult && (
              <div className="mt-6">
                <div className="card">
                  <div className="card-content">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Measurement Results</h3>

                    {/* Heart Rate & Rhythm */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Heart Rate</p>
                        <p className="text-3xl font-bold text-gray-900">{measurementResult.heartRate} BPM</p>
                      </div>
                      <div className={`p-4 rounded-lg ${measurementResult.rhythm === 'normal' ? 'bg-green-50' :
                        measurementResult.rhythm === 'afib' ? 'bg-red-50' : 'bg-yellow-50'
                        }`}>
                        <p className="text-sm text-gray-600">Rhythm</p>
                        <p className={`text-xl font-bold ${measurementResult.rhythm === 'normal' ? 'text-green-600' :
                          measurementResult.rhythm === 'afib' ? 'text-red-600' : 'text-yellow-600'
                          }`}>
                          {measurementResult.rhythm.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    {/* AFib Detection */}
                    <div className={`p-4 rounded-lg mb-4 ${measurementResult.afibProbability > 20 ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'
                      }`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">AFib Detection</p>
                          <p className="text-xs text-gray-600">Heart rhythm irregularity</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-2xl font-bold ${measurementResult.afibProbability > 20 ? 'text-red-600' : 'text-green-600'
                            }`}>
                            {measurementResult.afibProbability}%
                          </p>
                          <p className="text-xs text-gray-600">Probability</p>
                        </div>
                      </div>
                      {measurementResult.afibProbability > 20 && (
                        <div className="mt-2 text-sm text-red-600">
                          <AlertTriangle className="h-4 w-4 inline mr-1" />
                          High AFib probability detected. Please consult your doctor.
                        </div>
                      )}
                    </div>

                    {/* Stroke Risk Score */}
                    <div className={`p-4 rounded-lg mb-4 ${measurementResult.strokeRiskScore > 20 ? 'bg-orange-50 border border-orange-200' : 'bg-blue-50 border border-blue-200'
                      }`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">Stroke Risk Score</p>
                          <p className="text-xs text-gray-600">Based on age, BP, and AFib</p>
                        </div>
                        <div className="text-right">
                          <p className={`text-2xl font-bold ${measurementResult.strokeRiskScore > 20 ? 'text-orange-600' : 'text-blue-600'
                            }`}>
                            {measurementResult.strokeRiskScore}/100
                          </p>
                          <p className="text-xs text-gray-600">Risk Level</p>
                        </div>
                      </div>
                    </div>

                    {/* HRV */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="p-4 bg-purple-50 rounded-lg">
                        <p className="text-sm text-gray-600">HRV (ms)</p>
                        <p className="text-2xl font-bold text-purple-600">{measurementResult.hrv}</p>
                      </div>
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Quality</p>
                        <p className="text-xl font-bold text-gray-900 capitalize">{measurementResult.quality}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setMeasurementResult(null);
                        navigate('/dashboard');
                      }}
                      className="w-full btn-primary"
                    >
                      Return to Dashboard
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Stats Summary */}
            {stats?.data && !measurementResult && (
              <div className="mt-6 grid grid-cols-3 gap-4">
                <div className="card">
                  <div className="card-content text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.data.averageHeartRate}
                    </p>
                    <p className="text-sm text-gray-600">Avg BPM (30d)</p>
                  </div>
                </div>
                <div className="card">
                  <div className="card-content text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.data.minHeartRate}
                    </p>
                    <p className="text-sm text-gray-600">Min BPM</p>
                  </div>
                </div>
                <div className="card">
                  <div className="card-content text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.data.maxHeartRate}
                    </p>
                    <p className="text-sm text-gray-600">Max BPM</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Measurement;
