import React, { useState, useEffect } from 'react';

const StaticFallback = () => {
  const [dataSources, setDataSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadStaticData();
  }, []);

  const loadStaticData = async () => {
    try {
      setLoading(true);
      
      // Try to fetch data from API first
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001';
      const response = await fetch(`${apiUrl}/redshift`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setDataSources(data);
      } else {
        throw new Error(`API returned ${response.status}`);
      }
    } catch (err) {
      console.warn('API not available, using static data:', err);
      // Use static mock data as fallback
      setDataSources(getStaticMockData());
    } finally {
      setLoading(false);
    }
  };

  const getStaticMockData = () => [
    {
      id: 1,
      tableName: 'acquisition.arjay_sales',
      displayName: 'Arjay',
      status: 'stale',
      lastLoaded: '2024-01-15T10:00:00Z',
      slaCutoff: '2024-01-14T12:00:00Z',
      notes: 'Data pipeline issue',
      trendPercentage: 65
    },
    {
      id: 2,
      tableName: 'acquisition.ops_data',
      displayName: 'OPS',
      status: 'fresh',
      lastLoaded: '2024-01-16T08:00:00Z',
      slaCutoff: '2024-01-16T10:00:00Z',
      notes: 'N/A',
      trendPercentage: 95
    },
    {
      id: 3,
      tableName: 'acquisition.pax_orders',
      displayName: 'PAX',
      status: 'fresh',
      lastLoaded: '2024-01-16T08:00:00Z',
      slaCutoff: '2024-01-16T09:00:00Z',
      notes: 'N/A',
      trendPercentage: 90
    },
    {
      id: 4,
      tableName: 'acquisition.ampac_inventory',
      displayName: 'AMPAC',
      status: 'stale',
      lastLoaded: '2024-01-15T17:00:00Z',
      slaCutoff: '2024-01-15T18:00:00Z',
      notes: 'Delayed upstream dependency',
      trendPercentage: 45
    },
    {
      id: 5,
      tableName: 'acquisition.vivabox_sales',
      displayName: 'Vivabox',
      status: 'fresh',
      lastLoaded: '2024-01-16T11:00:00Z',
      slaCutoff: '2024-01-16T12:00:00Z',
      notes: 'N/A',
      trendPercentage: 88
    }
  ];

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'fresh': return '#38a169';
      case 'stale': return '#e53e3e';
      case 'unknown': return '#d69e2e';
      default: return '#718096';
    }
  };

  if (loading) {
    return (
      <div className="static-fallback">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading data sources...</p>
        </div>
        <style jsx>{`
          .static-fallback {
            min-height: 100vh;
            background: #f7fafc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          .loading-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            gap: 1rem;
          }
          .spinner {
            width: 40px;
            height: 40px;
            border: 4px solid #e2e8f0;
            border-top: 4px solid #3182ce;
            border-radius: 50%;
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="static-fallback">
      <div className="header">
        <h1>📊 Data Source Freshness Dashboard</h1>
        <p className="subtitle">Static Fallback Mode - Application running in limited functionality</p>
        <div className="warning-banner">
          ⚠️ This is a static fallback view. Some features may be limited.
        </div>
      </div>

      <div className="content">
        <div className="controls">
          <button onClick={loadStaticData} className="refresh-btn">
            🔄 Refresh Data
          </button>
          <button onClick={() => window.location.reload()} className="reload-btn">
            🔄 Reload Application
          </button>
        </div>

        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Data Source</th>
                <th>Status</th>
                <th>Last Loaded</th>
                <th>SLA Cutoff</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {dataSources.map((source) => (
                <tr key={source.id}>
                  <td>
                    <strong>{source.displayName}</strong>
                    <div className="table-name">{source.tableName}</div>
                  </td>
                  <td>
                    <span 
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(source.status) }}
                    >
                      {source.status}
                    </span>
                  </td>
                  <td>{formatDate(source.lastLoaded)}</td>
                  <td>{formatDate(source.slaCutoff)}</td>
                  <td>{source.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="footer">
          <p>If you're seeing this view, the main application failed to load properly. 
             This static fallback provides basic data viewing functionality.</p>
        </div>
      </div>

      <style jsx>{`
        .static-fallback {
          min-height: 100vh;
          background: #f7fafc;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        .header {
          background: white;
          padding: 2rem;
          text-align: center;
          border-bottom: 1px solid #e2e8f0;
        }
        
        .header h1 {
          margin: 0 0 0.5rem 0;
          color: #2d3748;
          font-size: 2rem;
        }
        
        .subtitle {
          margin: 0 0 1rem 0;
          color: #718096;
          font-size: 1.1rem;
        }
        
        .warning-banner {
          background: #fed7d7;
          color: #c53030;
          padding: 0.75rem;
          border-radius: 8px;
          font-weight: 600;
          max-width: 600px;
          margin: 0 auto;
        }
        
        .content {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
        }
        
        .controls {
          display: flex;
          gap: 1rem;
          margin-bottom: 2rem;
          justify-content: center;
        }
        
        .refresh-btn, .reload-btn {
          padding: 0.75rem 1.5rem;
          border: none;
          border-radius: 8px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        
        .refresh-btn {
          background: #3182ce;
          color: white;
        }
        
        .refresh-btn:hover {
          background: #2c5aa0;
        }
        
        .reload-btn {
          background: #38a169;
          color: white;
        }
        
        .reload-btn:hover {
          background: #2f855a;
        }
        
        .data-table {
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          overflow: hidden;
          margin-bottom: 2rem;
        }
        
        table {
          width: 100%;
          border-collapse: collapse;
        }
        
        th, td {
          padding: 1rem;
          text-align: left;
          border-bottom: 1px solid #e2e8f0;
        }
        
        th {
          background: #f7fafc;
          font-weight: 600;
          color: #4a5568;
        }
        
        .table-name {
          font-size: 0.875rem;
          color: #718096;
          margin-top: 0.25rem;
        }
        
        .status-badge {
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 9999px;
          font-size: 0.875rem;
          font-weight: 600;
          text-transform: uppercase;
        }
        
        .footer {
          text-align: center;
          color: #718096;
          font-size: 0.875rem;
          padding: 1rem;
          background: white;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }
      `}</style>
    </div>
  );
};

export default StaticFallback; 