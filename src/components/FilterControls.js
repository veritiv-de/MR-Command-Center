import React from 'react';

const FilterControls = ({ showOnlyStale, onToggleStale, sortBy, onSortChange }) => {
  const sortOptions = [
    { value: 'lastLoaded', label: 'Sort by last loaded' },
    { value: 'name', label: 'Sort by name' },
    { value: 'status', label: 'Sort by status' }
  ];

  return (
    <div className="filter-controls">
      <div className="toggle-switch">
        <input
          type="checkbox"
          id="showOnlyStale"
          checked={showOnlyStale}
          onChange={(e) => onToggleStale(e.target.checked)}
        />
        <label htmlFor="showOnlyStale" className="toggle-slider"></label>
        <span className="text-sm text-gray-300">Show only stale</span>
      </div>

      <div className="relative">
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="sort-button appearance-none pr-8"
        >
          {sortOptions.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="material-icons absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
          expand_more
        </span>
      </div>
    </div>
  );
};

export default FilterControls; 