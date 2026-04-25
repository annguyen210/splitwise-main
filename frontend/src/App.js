import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import GuardianSetup from './pages/GuardianSetup';
import HeartPrintTraining from './pages/HeartPrintTraining';
import Measurement from './pages/Measurement';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import BreathingCoach from './pages/BreathingCoach';
import SymptomJournal from './pages/SymptomJournal';
import Medications from './pages/Medications';
import Weather from './pages/Weather';
import LoadingSpinner from './components/LoadingSpinner';

function App() {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
        <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/" />} />

        {/* Protected Routes */}
        {isAuthenticated && (
          <>
            <Route path="/" element={
              !user?.onboardingComplete ? <Navigate to="/onboarding" /> :
                !user?.heartPrintComplete ? <Navigate to="/heart-print" /> :
                  <Navigate to="/dashboard" />
            } />
            <Route path="/onboarding" element={
              user?.onboardingComplete ? <Navigate to="/" /> : <Onboarding />
            } />
            <Route path="/guardian" element={
              !user?.onboardingComplete ? <Navigate to="/onboarding" /> : <GuardianSetup />
            } />
            <Route path="/heart-print" element={
              !user?.onboardingComplete ? <Navigate to="/onboarding" /> :
                user?.heartPrintComplete ? <Navigate to="/dashboard" /> : <HeartPrintTraining />
            } />
            <Route path="/measurement" element={<Measurement />} />
            <Route path="/breathing-coach" element={<BreathingCoach />} />
            <Route path="/symptoms" element={<SymptomJournal />} />
            <Route path="/medications" element={<Medications />} />
            <Route path="/weather" element={<Weather />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
          </>
        )}

        <Route path="*" element={<Navigate to={isAuthenticated ? "/" : "/login"} />} />
      </Routes>
    </div>
  );
}

export default App;
