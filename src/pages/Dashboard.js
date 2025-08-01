import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import DataTable from '../components/DataTable';
import FilterControls from '../components/FilterControls';
import { fetchDataStatus } from '../services/api';

const Dashboard = () => {
  const [dataSources, setDataSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showOnlyStale, setShowOnlyStale] = useState(false);
  const [sortBy, setSortBy] = useState('lastLoaded');
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    loadDataStatus();
  }, []);

  const loadDataStatus = async () => {
    try {
      setLoading(true);
      const data = await fetchDataStatus();
      setDataSources(data);
      setError(null);
    } catch (err) {
      setError('Failed to load data status');
      console.error('Error loading data status:', err);
    } finally {
      setLoading(false);
    }
  };

  const testApiConnection = async () => {
    try {
      setTestResult({ status: 'testing', message: 'Testing API connection...' });
      console.log('🧪 Starting API connection test...');
      
      const startTime = Date.now();
      const data = await fetchDataStatus();
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      console.log('✅ API Test Successful:', {
        responseTime: `${responseTime}ms`,
        dataReceived: data.length,
        sampleData: data.slice(0, 2)
      });
      
      setTestResult({ 
        status: 'success', 
        message: `✅ API connected successfully! Response time: ${responseTime}ms, Data sources: ${data.length}`,
        details: {
          responseTime,
          dataCount: data.length,
          apiUrl: process.env.REACT_APP_API_URL || 'http://localhost:3001'
        }
      });
      
    } catch (err) {
      console.error('❌ API Test Failed:', err);
      setTestResult({ 
        status: 'error', 
        message: `❌ API connection failed: ${err.message}`,
        details: {
          error: err.message,
          code: err.code,
          apiUrl: process.env.REACT_APP_API_URL || 'http://localhost:3001'
        }
      });
    }
  };

  const filteredData = dataSources.filter(source => {
    if (showOnlyStale) {
      return source.status === 'stale' || source.status === 'unknown';
    }
    return true;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    switch (sortBy) {
      case 'lastLoaded':
        return new Date(b.lastLoaded) - new Date(a.lastLoaded);
      case 'name':
        return a.displayName.localeCompare(b.displayName);
      case 'status':
        return a.status.localeCompare(b.status);
      default:
        return 0;
    }
  });

  const handleRefresh = () => {
    loadDataStatus();
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span className="ml-3">Loading data sources...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="text-danger text-center">
          <p>{error}</p>
          <button 
            onClick={handleRefresh}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Data Source Freshness</h2>
        <div className="flex gap-2">
          <button 
            onClick={handleRefresh}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-2"
          >
            <span className="material-icons">refresh</span>
            Refresh
          </button>
          <button 
            onClick={testApiConnection}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-2"
          >
            <span className="material-icons">bug_report</span>
            Test API
          </button>
        </div>
      </div>

      {testResult && (
        <div className={`p-4 mb-4 rounded ${
          testResult.status === 'success' ? 'bg-green-100 border border-green-400 text-green-700' :
          testResult.status === 'error' ? 'bg-red-100 border border-red-400 text-red-700' :
          'bg-blue-100 border border-blue-400 text-blue-700'
        }`}>
          <div className="font-semibold">{testResult.message}</div>
          {testResult.details && (
            <div className="mt-2 text-sm">
              <pre className="bg-gray-100 p-2 rounded text-xs overflow-x-auto">
                {JSON.stringify(testResult.details, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Debug Information */}
      <div className="p-4 mb-4 bg-gray-100 border border-gray-300 rounded">
        <div className="font-semibold text-gray-700 mb-2">🔧 Debug Information</div>
        <div className="text-sm text-gray-600">
          <div><strong>Current API URL:</strong> {process.env.REACT_APP_API_URL || 'NOT SET'}</div>
          <div><strong>Environment:</strong> {process.env.NODE_ENV || 'NOT SET'}</div>
          <div><strong>Build Time:</strong> {process.env.REACT_APP_BUILD_TIME || 'NOT SET'}</div>
          <div><strong>Window Config:</strong> {window.APP_CONFIG ? 'Available' : 'NOT AVAILABLE'}</div>
          {window.APP_CONFIG && (
            <div className="mt-2">
              <pre className="bg-white p-2 rounded text-xs overflow-x-auto">
                {JSON.stringify(window.APP_CONFIG, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>

      <FilterControls
        showOnlyStale={showOnlyStale}
        onToggleStale={setShowOnlyStale}
        sortBy={sortBy}
        onSortChange={setSortBy}
      />

      <DataTable data={sortedData} />
    </div>
  );
};

export default Dashboard; 