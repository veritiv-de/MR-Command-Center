import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null, 
      errorInfo: null,
      isInitializationError: false 
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { 
      hasError: true, 
      isInitializationError: true 
    };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error to console for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
  }

  handleRetry = () => {
    this.setState({ 
      hasError: false, 
      error: null, 
      errorInfo: null,
      isInitializationError: false 
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-container">
            <div className="error-header">
              <h1>⚠️ Application Error</h1>
              <p>Something went wrong while loading the application.</p>
            </div>
            
            <div className="error-content">
              <div className="error-actions">
                <button 
                  onClick={this.handleRetry}
                  className="retry-button"
                >
                  🔄 Retry Application
                </button>
                <button 
                  onClick={() => window.location.reload()}
                  className="reload-button"
                >
                  🔄 Reload Page
                </button>
              </div>
              
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <div className="error-details">
                  <h3>Error Details (Development Only):</h3>
                  <details>
                    <summary>Click to expand error details</summary>
                    <pre className="error-stack">
                      {this.state.error && this.state.error.toString()}
                      {this.state.errorInfo && this.state.errorInfo.componentStack}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          </div>
          
          <style jsx>{`
            .error-boundary {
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
              max-width: 600px;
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
            
            .error-actions {
              display: flex;
              gap: 1rem;
              justify-content: center;
              margin-bottom: 2rem;
            }
            
            .retry-button, .reload-button {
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
            
            .reload-button {
              background: #38a169;
              color: white;
            }
            
            .reload-button:hover {
              background: #2f855a;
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
            }
          `}</style>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary; 