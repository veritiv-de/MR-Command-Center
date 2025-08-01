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
        <button 
          onClick={handleRefresh}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-2"
        >
          <span className="material-icons">refresh</span>
          Refresh
        </button>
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