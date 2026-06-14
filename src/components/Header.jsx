import React from 'react';

export default function Header({ activeView, theme, onThemeToggle, onMobileMenuToggle, currentUser }) {
  const getBreadcrumbTitle = () => {
    switch (activeView) {
      case 'dashboard': return 'Dashboard Overview';
      case 'leads': return 'Leads Directory';
      case 'analytics': return 'Performance Analytics';
      case 'reports': return 'Summary Reports';
      case 'settings': return 'System Settings';
      default: return 'CRM Workspace';
    }
  };

  return (
    <header className="app-navbar">
      <div className="navbar-left">
        {/* Toggle mobile sidebar */}
        <button className="nav-toggle-btn" onClick={onMobileMenuToggle}>
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" x2="20" y1="12" y2="12" />
            <line x1="4" x2="20" y1="6" y2="6" />
            <line x1="4" x2="20" y1="18" y2="18" />
          </svg>
        </button>

        <div className="breadcrumbs">
          <span className="breadcrumb-item">LeadFlow CRM</span>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-active">{getBreadcrumbTitle()}</span>
        </div>
      </div>

      <div className="navbar-right">
        {/* Theme Toggle Button */}
        <button 
          className="theme-toggle-btn" 
          onClick={onThemeToggle}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2" />
              <path d="M12 20v2" />
              <path d="m4.93 4.93 1.41 1.41" />
              <path d="m17.66 17.66 1.41 1.41" />
              <path d="M2 12h2" />
              <path d="M20 12h2" />
              <path d="m6.34 17.66-1.41 1.41" />
              <path d="m19.07 4.93-1.41 1.41" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          )}
        </button>

        {/* Notifications Icon Button */}
        <button className="notification-btn" title="View Alerts">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
          <span className="notification-badge"></span>
        </button>

        {/* User Quick Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderLeft: '1px solid var(--border-color)', paddingLeft: '16px' }}>
          <div 
            className="user-avatar" 
            style={{ width: '34px', height: '34px', fontSize: '13px' }}
          >
            {currentUser.avatarSeed || currentUser.name.charAt(0)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '13px', fontWeight: '600', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {currentUser.name.split(' ')[0]}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
