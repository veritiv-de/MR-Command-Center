import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Header = () => {
  const location = useLocation();

  return (
    <header className="header">
      <div className="header-content">
        <div className="logo">
          <div className="logo-icon">
            <span className="material-icons">schema</span>
          </div>
          <h1 className="logo-text">Data Engineering Command Center</h1>
        </div>
        
        <nav className="nav">
          <Link 
            to="/dashboard" 
            className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link 
            to="/config" 
            className={`nav-link ${location.pathname === '/config' ? 'active' : ''}`}
          >
            Configuration
          </Link>
          
          <div className="flex items-center gap-4">
            <button className="text-gray-400 hover:text-white transition-colors">
              <span className="material-icons">notifications</span>
            </button>
            <button className="p-1 rounded-full border-2 border-gray-600 hover:border-blue-500 transition-colors">
              <div className="w-8 h-8 bg-gray-500 rounded-full"></div>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Header; 