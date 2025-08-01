import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import StaticFallback from './components/StaticFallback';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Configuration from './pages/Configuration';
import './App.css';

function App() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initializationError, setInitializationError] = useState(null);
  const [useStaticMode, setUseStaticMode] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      console.log('🚀 Initializing application...');
      
      // Check if required dependencies are available
      if (typeof React === 'undefined') {
        throw new Error('React is not available');
      }

      // Check if browser supports required features
      if (!window.fetch) {
        throw new Error('Fetch API is not supported');
      }

      // Test basic API connectivity
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001';
      console.log('🔍 Testing API connectivity:', apiUrl);
      
      try {
        const response = await fetch(`${apiUrl}/health`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          timeout: 5000
        });
        
        if (!response.ok) {
          console.warn('⚠️ API health check failed, but continuing...');
        } else {
          console.log('✅ API health check passed');
        }
      } catch (apiError) {
        console.warn('⚠️ API not available, but continuing with static mode capability:', apiError);
      }

      // Check if routing is working
      if (!window.history || !window.history.pushState) {
        throw new Error('Browser history API is not supported');
      }

      setIsInitialized(true);
      console.log('✅ Application initialized successfully');
      
    } catch (error) {
      console.error('❌ Application initialization failed:', error);
      setInitializationError(error);
      
      // If it's a critical error, switch to static mode
      if (error.message.includes('React') || error.message.includes('Fetch API')) {
        setUseStaticMode(true);
      }
    }
  };

  const handleRetryInitialization = () => {
    setInitializationError(null);
    setUseStaticMode(false);
    setIsInitialized(false);
    initializeApp();
  };

  const handleSwitchToStaticMode = () => {
    setUseStaticMode(true);
    setInitializationError(null);
  };

  // Show static fallback if explicitly requested or if critical initialization failed
  if (useStaticMode) {
    return <StaticFallback />;
  }

  // Show initialization error with options to retry or use static mode
  if (initializationError && !isInitialized) {
    return (
      <div className="initialization-error">
        <div className="error-container">
          <div className="error-header">
            <h1>⚠️ Application Initialization Failed</h1>
            <p>There was an error while starting the application.</p>
          </div>
          
          <div className="error-content">
            <div className="error-message">
              <strong>Error:</strong> {initializationError.message}
            </div>
            
            <div className="error-actions">
              <button 
                onClick={handleRetryInitialization}
                className="retry-button"
              >
                🔄 Retry Initialization
              </button>
              <button 
                onClick={handleSwitchToStaticMode}
                className="static-mode-button"
              >
                📊 Use Static Mode
              </button>
              <button 
                onClick={() => window.location.reload()}
                className="reload-button"
              >
                🔄 Reload Page
              </button>
            </div>
            
            {process.env.NODE_ENV === 'development' && (
              <div className="error-details">
                <h3>Debug Information:</h3>
                <pre className="error-stack">
                  {initializationError.stack}
                </pre>
              </div>
            )}
          </div>
        </div>
        
        <style jsx>{`
          .initialization-error {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .error-container {
            background: white;
            border-radius: 12px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            padding: 2rem;
            max-width: 700px;
            width: 90%;
            text-align: center;
          }
          
          .error-header h1 {
            color: #e53e3e;
            margin: 0 0 1rem 0;
            font-size: 2rem;
          }
          
          .error-header p {
            color: #4a5568;
            margin: 0 0 2rem 0;
            font-size: 1.1rem;
          }
          
          .error-message {
            background: #fed7d7;
            color: #c53030;
            padding: 1rem;
            border-radius: 8px;
            margin-bottom: 2rem;
            text-align: left;
          }
          
          .error-actions {
            display: flex;
            gap: 1rem;
            justify-content: center;
            margin-bottom: 2rem;
            flex-wrap: wrap;
          }
          
          .retry-button, .static-mode-button, .reload-button {
            padding: 0.75rem 1.5rem;
            border: none;
            border-radius: 8px;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
          }
          
          .retry-button {
            background: #3182ce;
            color: white;
          }
          
          .retry-button:hover {
            background: #2c5aa0;
            transform: translateY(-2px);
          }
          
          .static-mode-button {
            background: #38a169;
            color: white;
          }
          
          .static-mode-button:hover {
            background: #2f855a;
            transform: translateY(-2px);
          }
          
          .reload-button {
            background: #d69e2e;
            color: white;
          }
          
          .reload-button:hover {
            background: #b7791f;
            transform: translateY(-2px);
          }
          
          .error-details {
            margin-top: 2rem;
            text-align: left;
          }
          
          .error-details h3 {
            color: #2d3748;
            margin-bottom: 1rem;
          }
          
          .error-stack {
            background: #f7fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 1rem;
            font-size: 0.875rem;
            color: #4a5568;
            overflow-x: auto;
            white-space: pre-wrap;
            max-height: 300px;
            overflow-y: auto;
          }
        `}</style>
      </div>
    );
  }

  // Show loading state while initializing
  if (!isInitialized) {
    return (
      <div className="initialization-loading">
        <div className="loading-container">
          <div className="spinner"></div>
          <h2>Initializing Application...</h2>
          <p>Please wait while we set up your dashboard.</p>
        </div>
        
        <style jsx>{`
          .initialization-loading {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          
          .loading-container {
            background: white;
            border-radius: 12px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
            padding: 3rem;
            text-align: center;
            max-width: 400px;
            width: 90%;
          }
          
          .spinner {
            width: 60px;
            height: 60px;
            border: 6px solid #e2e8f0;
            border-top: 6px solid #3182ce;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 2rem auto;
          }
          
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          
          h2 {
            color: #2d3748;
            margin: 0 0 1rem 0;
            font-size: 1.5rem;
          }
          
          p {
            color: #718096;
            margin: 0;
            font-size: 1rem;
          }
        `}</style>
      </div>
    );
  }

  // Main application with error boundary
  return (
    <ErrorBoundary>
      <Router>
        <div className="App">
          <Header />
          <main className="main-content">
            <Routes>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/config" element={<Configuration />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App; 