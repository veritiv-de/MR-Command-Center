import React, { useState, useEffect } from 'react';
import ConfigTable from '../components/ConfigTable';
import AddDataSourceModal from '../components/AddDataSourceModal';
import { fetchConfig, saveConfig } from '../services/api';

const Configuration = () => {
  const [configData, setConfigData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const data = await fetchConfig();
      setConfigData(data);
      setError(null);
    } catch (err) {
      setError('Failed to load configuration');
      console.error('Error loading config:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (updatedData) => {
    try {
      await saveConfig(updatedData);
      setConfigData(updatedData);
      setEditingId(null);
    } catch (err) {
      setError('Failed to save configuration');
      console.error('Error saving config:', err);
    }
  };

  const handleAddDataSource = async (newDataSource) => {
    try {
      const updatedData = [...configData, { ...newDataSource, id: Date.now() }];
      await handleSave(updatedData);
      setShowAddModal(false);
    } catch (err) {
      setError('Failed to add data source');
      console.error('Error adding data source:', err);
    }
  };

  const handleDeleteDataSource = async (id) => {
    try {
      const updatedData = configData.filter(item => item.id !== id);
      await handleSave(updatedData);
    } catch (err) {
      setError('Failed to delete data source');
      console.error('Error deleting data source:', err);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span className="ml-3">Loading configuration...</span>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Data Source Configuration</h2>
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-2"
        >
          <span className="material-icons">add</span>
          Add New Data Source
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/20 border border-red-500/30 rounded text-red-400">
          {error}
        </div>
      )}

      <ConfigTable
        data={configData}
        onSave={handleSave}
        onDelete={handleDeleteDataSource}
        editingId={editingId}
        setEditingId={setEditingId}
      />

      {showAddModal && (
        <AddDataSourceModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddDataSource}
        />
      )}
    </div>
  );
};

export default Configuration; 