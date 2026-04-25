// AI Processor for HeartSense - Analyzes PPG data and heart rate patterns

class AIProcessor {
  constructor() {
    this.baselineCache = new Map();
  }

  async analyzePPGData({ rawPpgData, heartRate, baselineMeasurements, measurementType, userData }) {
    try {
      // Calculate baseline heart rate from user's training measurements
      const baselineHeartRate = this.calculateBaselineHeartRate(baselineMeasurements);
      const baselineDeviation = baselineHeartRate ? Math.abs(heartRate - baselineHeartRate) : 0;

      // Analyze PPG signal quality
      const signalQuality = this.analyzeSignalQuality(rawPpgData);

      // Detect heart rhythm with AFib detection
      const rhythmAnalysis = this.detectHeartRhythm(rawPpgData, heartRate, baselineDeviation);

      // Calculate confidence score
      const confidence = this.calculateConfidence(signalQuality, rhythmAnalysis.rhythm, baselineDeviation);

      // Detect anomalies
      const anomalies = this.detectAnomalies(rawPpgData, heartRate, rhythmAnalysis.rhythm, baselineDeviation);

      // Calculate HRV (Heart Rate Variability)
      const hrv = this.calculateHRV(rawPpgData);

      // Calculate Stroke Risk Score
      const strokeRisk = this.calculateStrokeRiskScore(userData || {}, {
        heartRate,
        afib: rhythmAnalysis.rhythm === 'afib',
        bloodPressure: userData?.bloodPressure
      });

      return {
        rhythm: rhythmAnalysis.rhythm,
        confidence,
        anomalies,
        baselineDeviation,
        baselineHeartRate,
        signalQuality,
        afibProbability: rhythmAnalysis.afibProbability,
        rrIrregularity: rhythmAnalysis.rrIrregularity,
        hrv,
        strokeRiskScore: strokeRisk.score,
        strokeRiskFactors: strokeRisk.factors
      };
    } catch (error) {
      console.error('AI analysis error:', error);
      return {
        rhythm: 'unknown',
        confidence: 0,
        anomalies: [],
        baselineDeviation: 0,
        baselineHeartRate: 0,
        signalQuality: 'poor',
        afibProbability: 0,
        rrIrregularity: 0,
        hrv: 0,
        strokeRiskScore: 0,
        strokeRiskFactors: {}
      };
    }
  }

  calculateBaselineHeartRate(baselineMeasurements) {
    if (!baselineMeasurements || baselineMeasurements.length === 0) {
      return null;
    }

    const heartRates = baselineMeasurements.map(m => m.heartRate);
    const sum = heartRates.reduce((a, b) => a + b, 0);
    return Math.round(sum / heartRates.length);
  }

  analyzeSignalQuality(rawPpgData) {
    if (!rawPpgData || rawPpgData.length === 0) {
      return 'poor';
    }

    // Calculate signal-to-noise ratio
    const values = rawPpgData.map(d => d.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    // Calculate signal quality based on standard deviation and consistency
    const signalToNoise = mean / (stdDev || 1);

    if (signalToNoise > 5) return 'excellent';
    if (signalToNoise > 3) return 'good';
    if (signalToNoise > 1.5) return 'fair';
    return 'poor';
  }

  detectHeartRhythm(rawPpgData, heartRate, baselineDeviation) {
    if (!rawPpgData || rawPpgData.length < 10) {
      return {
        rhythm: 'unknown',
        afibProbability: 0,
        rrIrregularity: 0
      };
    }

    const values = rawPpgData.map(d => d.value);

    // Calculate RR intervals (time between heartbeats)
    const peaks = this.findPeaks(values);
    const rrIntervals = [];
    for (let i = 1; i < peaks.length; i++) {
      const interval = rawPpgData[peaks[i]].timestamp - rawPpgData[peaks[i - 1]].timestamp;
      rrIntervals.push(interval);
    }

    // Calculate RR irregularity (key for AFib detection)
    const rrIrregularity = this.calculateRRIrregularity(rrIntervals);

    // Detect AFib based on RR irregularity
    const afibProbability = this.detectAFib(rrIrregularity, heartRate);

    // Determine rhythm based on heart rate and irregularity
    let rhythm;
    if (afibProbability > 70) {
      rhythm = 'afib';
    } else if (heartRate > 100) {
      rhythm = 'tachycardia';
    } else if (heartRate < 60) {
      rhythm = 'bradycardia';
    } else if (rrIrregularity > 0.3) {
      rhythm = 'irregular';
    } else if (baselineDeviation > 20) {
      rhythm = 'irregular';
    } else {
      rhythm = 'normal';
    }

    return {
      rhythm,
      afibProbability,
      rrIrregularity
    };
  }

  calculateRRIrregularity(rrIntervals) {
    if (rrIntervals.length < 2) return 0;

    const mean = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
    const variance = rrIntervals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / rrIntervals.length;
    const stdDev = Math.sqrt(variance);

    // Coefficient of variation (CV) as irregularity metric
    const cv = stdDev / mean;
    return Math.min(cv, 1); // Normalize to 0-1
  }

  detectAFib(rrIrregularity, heartRate) {
    // AFib is characterized by highly irregular RR intervals
    // even when heart rate is normal
    let probability = 0;

    if (rrIrregularity > 0.25) {
      probability = Math.min(rrIrregularity * 2.5 * 100, 100);
    }

    // AFib often presents with irregular rhythm regardless of HR
    // but is more suspicious if HR is abnormal
    if (heartRate > 100 || heartRate < 60) {
      probability = Math.min(probability + 10, 100);
    }

    return probability;
  }

  calculateHRV(rawPpgData) {
    if (!rawPpgData || rawPpgData.length < 10) return 0;

    const values = rawPpgData.map(d => d.value);
    const peaks = this.findPeaks(values);

    if (peaks.length < 2) return 0;

    const rrIntervals = [];
    for (let i = 1; i < peaks.length; i++) {
      rrIntervals.push(rawPpgData[peaks[i]].timestamp - rawPpgData[peaks[i - 1]].timestamp);
    }

    // Calculate RMSSD (Root Mean Square of Successive Differences)
    if (rrIntervals.length < 2) return 0;

    const differences = [];
    for (let i = 1; i < rrIntervals.length; i++) {
      differences.push(rrIntervals[i] - rrIntervals[i - 1]);
    }

    const sumSquares = differences.reduce((a, b) => a + b * b, 0);
    const rmssd = Math.sqrt(sumSquares / differences.length);

    return Math.round(rmssd);
  }

  calculateStrokeRiskScore(userData, measurementData) {
    let score = 0;
    const factors = {};

    // Age factor (0-30 points)
    const age = userData.age || 0;
    if (age >= 75) {
      score += 30;
      factors.age = 75;
    } else if (age >= 65) {
      score += 25;
      factors.age = 65;
    } else if (age >= 55) {
      score += 15;
      factors.age = 55;
    } else if (age >= 45) {
      score += 5;
      factors.age = 45;
    } else {
      factors.age = age;
    }

    // Blood pressure factor (0-25 points)
    const bp = measurementData.bloodPressure || userData.bloodPressure;
    if (bp && bp.systolic) {
      if (bp.systolic >= 160) {
        score += 25;
        factors.bloodPressure = bp;
      } else if (bp.systolic >= 140) {
        score += 15;
        factors.bloodPressure = bp;
      } else if (bp.systolic >= 120) {
        score += 5;
        factors.bloodPressure = bp;
      } else {
        factors.bloodPressure = bp;
      }
    }

    // AFib factor (0-20 points)
    if (measurementData.afib) {
      score += 20;
      factors.afib = true;
    } else {
      factors.afib = false;
    }

    // Diabetes factor (0-10 points)
    if (userData.medicalHistory?.toLowerCase().includes('diabetes') || userData.medicalHistory?.toLowerCase().includes('tiểu đường')) {
      score += 10;
      factors.diabetes = true;
    } else {
      factors.diabetes = false;
    }

    // Smoking factor (0-10 points)
    if (userData.medicalHistory?.toLowerCase().includes('smoking') || userData.medicalHistory?.toLowerCase().includes('hút thuốc')) {
      score += 10;
      factors.smoking = true;
    } else {
      factors.smoking = false;
    }

    // Previous stroke factor (0-30 points)
    if (userData.medicalHistory?.toLowerCase().includes('stroke') || userData.medicalHistory?.toLowerCase().includes('đột quỵ')) {
      score += 30;
      factors.previousStroke = true;
    } else {
      factors.previousStroke = false;
    }

    // Heart rate factor (0-5 points)
    if (measurementData.heartRate > 100 || measurementData.heartRate < 50) {
      score += 5;
    }

    return {
      score: Math.min(score, 100),
      factors
    };
  }

  calculateConfidence(signalQuality, rhythm, baselineDeviation) {
    let confidence = 50;

    // Signal quality impact
    if (signalQuality === 'excellent') confidence += 30;
    else if (signalQuality === 'good') confidence += 20;
    else if (signalQuality === 'fair') confidence += 10;
    else confidence -= 20;

    // Rhythm impact
    if (rhythm === 'normal') confidence += 15;
    else if (rhythm === 'irregular') confidence -= 10;
    else confidence -= 5;

    // Baseline deviation impact
    if (baselineDeviation < 10) confidence += 5;
    else if (baselineDeviation > 30) confidence -= 15;

    return Math.max(0, Math.min(100, confidence));
  }

  detectAnomalies(rawPpgData, heartRate, rhythm, baselineDeviation) {
    const anomalies = [];

    // Heart rate anomalies
    if (heartRate > 120) {
      anomalies.push({
        type: 'high_heart_rate',
        severity: 'high',
        timestamp: Date.now()
      });
    } else if (heartRate > 100) {
      anomalies.push({
        type: 'elevated_heart_rate',
        severity: 'medium',
        timestamp: Date.now()
      });
    } else if (heartRate < 50) {
      anomalies.push({
        type: 'low_heart_rate',
        severity: 'high',
        timestamp: Date.now()
      });
    } else if (heartRate < 60) {
      anomalies.push({
        type: 'reduced_heart_rate',
        severity: 'medium',
        timestamp: Date.now()
      });
    }

    // Baseline deviation anomalies
    if (baselineDeviation > 30) {
      anomalies.push({
        type: 'significant_baseline_deviation',
        severity: 'high',
        timestamp: Date.now()
      });
    } else if (baselineDeviation > 20) {
      anomalies.push({
        type: 'moderate_baseline_deviation',
        severity: 'medium',
        timestamp: Date.now()
      });
    }

    // Rhythm anomalies
    if (rhythm === 'irregular') {
      anomalies.push({
        type: 'irregular_rhythm',
        severity: 'high',
        timestamp: Date.now()
      });
    } else if (rhythm === 'tachycardia') {
      anomalies.push({
        type: 'tachycardia',
        severity: 'medium',
        timestamp: Date.now()
      });
    } else if (rhythm === 'bradycardia') {
      anomalies.push({
        type: 'bradycardia',
        severity: 'medium',
        timestamp: Date.now()
      });
    }

    return anomalies;
  }

  // Calculate heart rate from raw PPG data (for real-time processing)
  calculateHeartRateFromPPG(rawPpgData) {
    if (!rawPpgData || rawPpgData.length < 2) {
      return null;
    }

    // Find peaks in PPG signal
    const peaks = this.findPeaks(rawPpgData.map(d => d.value));

    if (peaks.length < 2) {
      return null;
    }

    // Calculate intervals between peaks
    const intervals = [];
    for (let i = 1; i < peaks.length; i++) {
      intervals.push(rawPpgData[peaks[i]].timestamp - rawPpgData[peaks[i - 1]].timestamp);
    }

    // Average interval in milliseconds
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;

    // Convert to BPM
    const heartRate = Math.round(60000 / avgInterval);

    return Math.max(30, Math.min(250, heartRate));
  }

  findPeaks(values) {
    const peaks = [];
    const threshold = 0.3; // Threshold for peak detection

    for (let i = 1; i < values.length - 1; i++) {
      if (values[i] > values[i - 1] && values[i] > values[i + 1]) {
        // Check if peak is significant enough
        const localMax = Math.max(...values.slice(Math.max(0, i - 5), Math.min(values.length, i + 5)));
        if (values[i] >= threshold * localMax) {
          peaks.push(i);
        }
      }
    }

    return peaks;
  }
}

module.exports = new AIProcessor();
