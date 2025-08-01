import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Global error handler for unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  event.preventDefault();
});

// Global error handler for uncaught errors
window.addEventListener('error', (event) => {
  console.error('Uncaught error:', event.error);
});

// Create root with error handling
const rootElement = document.getElementById('root');

if (!rootElement) {
  // If root element doesn't exist, create a fallback
  const fallbackElement = document.createElement('div');
  fallbackElement.innerHTML = `
    <div style="
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: white;
      text-align: center;
      padding: 2rem;
    ">
      <div>
        <h1>⚠️ Application Error</h1>
        <p>The application root element was not found.</p>
        <button onclick="window.location.reload()" style="
          padding: 0.75rem 1.5rem;
          border: none;
          border-radius: 8px;
          background: white;
          color: #667eea;
          font-weight: 600;
          cursor: pointer;
          margin-top: 1rem;
        ">
          🔄 Reload Page
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(fallbackElement);
} else {
  try {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  } catch (error) {
    console.error('Failed to render React app:', error);
    
    // Create a fallback UI if React rendering fails
    rootElement.innerHTML = `
      <div style="
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: white;
        text-align: center;
        padding: 2rem;
      ">
        <div>
          <h1>⚠️ React Rendering Failed</h1>
          <p>There was an error while rendering the React application.</p>
          <div style="
            background: rgba(255, 255, 255, 0.1);
            padding: 1rem;
            border-radius: 8px;
            margin: 1rem 0;
            font-family: monospace;
            font-size: 0.875rem;
            text-align: left;
            max-width: 500px;
            overflow-x: auto;
          ">
            ${error.message}
          </div>
          <button onclick="window.location.reload()" style="
            padding: 0.75rem 1.5rem;
            border: none;
            border-radius: 8px;
            background: white;
            color: #667eea;
            font-weight: 600;
            cursor: pointer;
            margin-top: 1rem;
          ">
            🔄 Reload Page
          </button>
        </div>
      </div>
    `;
  }
} 