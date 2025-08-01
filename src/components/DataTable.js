import React from 'react';
import { format } from 'date-fns';

const DataTable = ({ data }) => {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'fresh':
        return <span className="material-icons">check_circle</span>;
      case 'stale':
        return <span className="material-icons">warning</span>;
      case 'unknown':
        return <span className="material-icons">help_outline</span>;
      default:
        return <span className="material-icons">help_outline</span>;
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'fresh':
        return 'status-fresh';
      case 'stale':
        return 'status-stale';
      case 'unknown':
        return 'status-unknown';
      default:
        return 'status-unknown';
    }
  };

  const formatDateTime = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy h:mm a');
    } catch {
      return 'Unknown';
    }
  };

  const handleRowClick = (source) => {
    // TODO: Implement historical load modal
    console.log('Opening historical data for:', source.displayName);
  };

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-muted">
        <span className="material-icons text-4xl mb-4">inbox</span>
        <p>No data sources found</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="data-table">
        <thead>
          <tr>
            <th>SOURCE</th>
            <th>STATUS</th>
            <th>TREND (30D)</th>
            <th>LAST LOADED</th>
            <th>SLA CUTOFF</th>
            <th>NOTES</th>
          </tr>
        </thead>
        <tbody>
          {data.map((source, index) => (
            <tr 
              key={source.id || index}
              onClick={() => handleRowClick(source)}
              className="cursor-pointer"
            >
              <td>
                <div className="font-medium">{source.displayName}</div>
                <div className="text-sm text-muted">{source.tableName}</div>
              </td>
              <td>
                <div className={getStatusClass(source.status)}>
                  {getStatusIcon(source.status)}
                  <span className="capitalize">{source.status}</span>
                </div>
              </td>
              <td>
                <div className="w-24 h-5">
                  {/* TODO: Implement trend visualization */}
                  <div className="w-full h-1 bg-gray-600 rounded">
                    <div 
                      className={`h-full rounded ${
                        source.status === 'fresh' ? 'bg-green-500' : 
                        source.status === 'stale' ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${source.trendPercentage || 0}%` }}
                    ></div>
                  </div>
                </div>
              </td>
              <td>
                <div className="font-medium">{formatDateTime(source.lastLoaded)}</div>
                <div className="text-sm text-muted">UTC</div>
              </td>
              <td>
                <div className="font-medium">{formatDateTime(source.slaCutoff)}</div>
                <div className="text-sm text-muted">UTC</div>
              </td>
              <td>
                <div className="text-sm">
                  {source.notes || 'N/A'}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable; 