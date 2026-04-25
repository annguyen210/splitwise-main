import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Wind, Play, Pause, RotateCcw, ArrowLeft } from 'lucide-react';

const BreathingCoach = () => {
  const navigate = useNavigate();
  const [isBreathing, setIsBreathing] = useState(false);
  const [phase, setPhase] = useState('inhale'); // inhale, hold, exhale
  const [cycleCount, setCycleCount] = useState(0);
  const [hrv, setHrv] = useState(0);
  const [breathRate, setBreathRate] = useState(6); // breaths per minute
  const [duration, setDuration] = useState(60); // seconds
  const [elapsed, setElapsed] = useState(0);
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const startTimeRef = useRef(null);

  // Breathing pattern (4-7-8 technique: 4s inhale, 7s hold, 8s exhale)
  const inhaleDuration = 4;
  const holdDuration = 7;
  const exhaleDuration = 8;
  const totalCycleDuration = inhaleDuration + holdDuration + exhaleDuration;

  useEffect(() => {
    if (isBreathing) {
      startTimeRef.current = Date.now();
      animate();
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isBreathing]);

  const animate = () => {
    if (!isBreathing) return;

    const now = Date.now();
    const elapsed = (now - startTimeRef.current) / 1000;
    setElapsed(Math.floor(elapsed));

    const cycleTime = elapsed % totalCycleDuration;
    
    if (cycleTime < inhaleDuration) {
      setPhase('inhale');
    } else if (cycleTime < inhaleDuration + holdDuration) {
      setPhase('hold');
    } else {
      setPhase('exhale');
    }

    const cycleNumber = Math.floor(elapsed / totalCycleDuration);
    setCycleCount(cycleNumber);

    // Simulate HRV calculation (in real app, would use camera/sensor)
    const simulatedHRV = 50 + Math.random() * 30;
    setHrv(Math.round(simulatedHRV));

    if (elapsed >= duration) {
      stopBreathing();
      return;
    }

    drawBreathingCircle(cycleTime);
    animationRef.current = requestAnimationFrame(animate);
  };

  const drawBreathingCircle = (cycleTime) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const maxRadius = Math.min(canvas.width, canvas.height) / 2 - 20;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let radius, color;
    
    if (cycleTime < inhaleDuration) {
      // Inhale - expand
      const progress = cycleTime / inhaleDuration;
      radius = maxRadius * 0.3 + (maxRadius * 0.7 * progress);
      color = '#3b82f6'; // Blue
    } else if (cycleTime < inhaleDuration + holdDuration) {
      // Hold - steady
      radius = maxRadius;
      color = '#8b5cf6'; // Purple
    } else {
      // Exhale - contract
      const progress = (cycleTime - inhaleDuration - holdDuration) / exhaleDuration;
      radius = maxRadius - (maxRadius * 0.7 * progress);
      color = '#10b981'; // Green
    }

    // Draw circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color + '40'; // Transparent
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw inner circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.6, 0, 2 * Math.PI);
    ctx.fillStyle = color + '20';
    ctx.fill();

    // Draw text
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    let phaseText;
    if (phase === 'inhale') phaseText = 'Hít vào';
    else if (phase === 'hold') phaseText = 'Giữ lại';
    else phaseText = 'Thở ra';
    
    ctx.fillText(phaseText, centerX, centerY - 20);
    
    ctx.font = '16px Arial';
    ctx.fillText(`${Math.round((duration - elapsed))}s`, centerX, centerY + 20);
  };

  const startBreathing = () => {
    setIsBreathing(true);
    setCycleCount(0);
    setElapsed(0);
    setPhase('inhale');
  };

  const stopBreathing = () => {
    setIsBreathing(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
  };

  const resetBreathing = () => {
    stopBreathing();
    setCycleCount(0);
    setElapsed(0);
    setHrv(0);
    
    // Clear canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const getPhaseColor = () => {
    if (phase === 'inhale') return 'bg-blue-500';
    if (phase === 'hold') return 'bg-purple-500';
    return 'bg-green-500';
  };

  const getPhaseText = () => {
    if (phase === 'inhale') return 'Hít vào';
    if (phase === 'hold') return 'Giữ lại';
    return 'Thở ra';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="text-center">
            <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-purple-600">
              <Wind className="h-6 w-6 text-white" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-gray-900">
              Huấn Luyện Thở
            </h1>
            <p className="text-sm text-gray-600">
              Cải thiện biến thiên nhịp tim (HRV)
            </p>
          </div>
          <div className="w-10" />
        </div>

        {/* Breathing Circle */}
        <div className="card mb-6">
          <div className="card-content">
            <div className="flex justify-center">
              <canvas
                ref={canvasRef}
                width={300}
                height={300}
                className="rounded-full"
              />
            </div>
            
            <div className="text-center mt-4">
              <div className={`inline-flex items-center px-4 py-2 rounded-full ${getPhaseColor()} text-white`}>
                <Activity className="h-4 w-4 mr-2" />
                {getPhaseText()}
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="card">
            <div className="card-content text-center">
              <p className="text-2xl font-bold text-gray-900">{cycleCount}</p>
              <p className="text-sm text-gray-600">Vòng thở</p>
            </div>
          </div>
          <div className="card">
            <div className="card-content text-center">
              <p className="text-2xl font-bold text-gray-900">{hrv} ms</p>
              <p className="text-sm text-gray-600">HRV</p>
            </div>
          </div>
          <div className="card">
            <div className="card-content text-center">
              <p className="text-2xl font-bold text-gray-900">{elapsed}s</p>
              <p className="text-sm text-gray-600">Thời gian</p>
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="card mb-6">
          <div className="card-content">
            <h3 className="font-semibold text-gray-900 mb-4">Cài đặt</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Thời gian tập luyện (giây)
                </label>
                <input
                  type="range"
                  min={30}
                  max={300}
                  step={30}
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value))}
                  disabled={isBreathing}
                  className="w-full"
                />
                <p className="text-sm text-gray-600 mt-1">{duration} giây</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nhịp thở (vòng/phút)
                </label>
                <select
                  value={breathRate}
                  onChange={(e) => setBreathRate(parseInt(e.target.value))}
                  disabled={isBreathing}
                  className="input"
                >
                  <option value={4}>4 (Rất chậm)</option>
                  <option value={5}>5 (Chậm)</option>
                  <option value={6}>6 (Bình thường)</option>
                  <option value={7}>7 (Nhanh)</option>
                  <option value={8}>8 (Rất nhanh)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="card bg-blue-50 border-blue-200">
          <div className="card-content">
            <h3 className="font-semibold text-gray-900 mb-2">Hướng dẫn</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Hít vào mũi trong 4 giây</li>
              <li>• Giữ lại hơi thở trong 7 giây</li>
              <li>• Thở ra từ từ trong 8 giây</li>
              <li>• Lặp lại nhịp thở này</li>
              <li>• Thực hiện khi ngồi thoải mái, thư giãn</li>
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-6">
          {!isBreathing ? (
            <button
              onClick={startBreathing}
              className="flex-1 btn-primary py-3"
            >
              <Play className="h-5 w-5 mr-2" />
              Bắt đầu
            </button>
          ) : (
            <button
              onClick={stopBreathing}
              className="flex-1 btn-danger py-3"
            >
              <Pause className="h-5 w-5 mr-2" />
              Dừng
            </button>
          )}
          
          <button
            onClick={resetBreathing}
            className="btn-secondary px-6"
          >
            <RotateCcw className="h-5 w-5" />
          </button>
        </div>

        {/* HRV Info */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            HRV cao thường cho thấy trạng thái thư giãn tốt và sức khỏe tim mạch tốt.
          </p>
        </div>
      </div>
    </div>
  );
};

export default BreathingCoach;
