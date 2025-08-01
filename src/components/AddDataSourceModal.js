import React, { useState } from 'react';

const AddDataSourceModal = ({ onClose, onAdd }) => {
  const [formData, setFormData] = useState({
    tableName: '',
    displayName: '',
    slaThreshold: 1,
    trackingEnabled: true
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.tableName || !formData.displayName) {
      alert('Please fill in all required fields');
      return;
    }

    onAdd(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">Add New Data Source</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white"
          >
            <span className="material-icons">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Table Name *
            </label>
            <input
              type="text"
              value={formData.tableName}
              onChange={(e) => handleChange('tableName', e.target.value)}
              placeholder="e.g., acquisition.sales_data"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:border-blue-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Display Name *
            </label>
            <input
              type="text"
              value={formData.displayName}
              onChange={(e) => handleChange('displayName', e.target.value)}
              placeholder="e.g., Sales Data"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:border-blue-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              SLA Threshold (hours)
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={formData.slaThreshold}
              onChange={(e) => handleChange('slaThreshold', parseFloat(e.target.value))}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center">
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="trackingEnabled"
                checked={formData.trackingEnabled}
                onChange={(e) => handleChange('trackingEnabled', e.target.checked)}
              />
              <label htmlFor="trackingEnabled" className="toggle-slider"></label>
            </div>
            <span className="ml-3 text-sm text-gray-300">Enable tracking</span>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Add Data Source
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddDataSourceModal; 