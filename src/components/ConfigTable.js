import React, { useState } from 'react';

const ConfigTable = ({ data, onSave, onDelete, editingId, setEditingId }) => {
  const [editingData, setEditingData] = useState({});

  const handleEdit = (item) => {
    setEditingId(item.id);
    setEditingData({ ...item });
  };

  const handleSave = (id) => {
    const updatedData = data.map(item => 
      item.id === id ? editingData : item
    );
    onSave(updatedData);
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditingData({});
  };

  const handleChange = (field, value) => {
    setEditingData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleToggleTracking = (id) => {
    const updatedData = data.map(item => 
      item.id === id ? { ...item, trackingEnabled: !item.trackingEnabled } : item
    );
    onSave(updatedData);
  };

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-muted">
        <span className="material-icons text-4xl mb-4">settings</span>
        <p>No data sources configured</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="data-table">
        <thead>
          <tr>
            <th>TABLE NAME</th>
            <th>DISPLAY NAME</th>
            <th>SLA THRESHOLD (HOURS)</th>
            <th>TRACKING</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="font-mono text-sm">{item.tableName}</div>
              </td>
              <td>
                {editingId === item.id ? (
                  <input
                    type="text"
                    value={editingData.displayName || ''}
                    onChange={(e) => handleChange('displayName', e.target.value)}
                    className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white"
                  />
                ) : (
                  <div className="font-medium">{item.displayName}</div>
                )}
              </td>
              <td>
                {editingId === item.id ? (
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={editingData.slaThreshold || ''}
                    onChange={(e) => handleChange('slaThreshold', parseFloat(e.target.value))}
                    className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white"
                  />
                ) : (
                  <div>{item.slaThreshold} hours</div>
                )}
              </td>
              <td>
                <div className="toggle-switch">
                  <input
                    type="checkbox"
                    id={`tracking-${item.id}`}
                    checked={item.trackingEnabled}
                    onChange={() => handleToggleTracking(item.id)}
                    disabled={editingId === item.id}
                  />
                  <label htmlFor={`tracking-${item.id}`} className="toggle-slider"></label>
                </div>
              </td>
              <td>
                <div className="flex gap-2">
                  {editingId === item.id ? (
                    <>
                      <button
                        onClick={() => handleSave(item.id)}
                        className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                      >
                        Save
                      </button>
                      <button
                        onClick={handleCancel}
                        className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleEdit(item)}
                        className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDelete(item.id)}
                        className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ConfigTable; 