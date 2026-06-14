import React, { useState } from 'react';

export default function Login({ onLogin, addToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [customRole, setCustomRole] = useState('admin');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      addToast('Invalid email format.', 'error');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      addToast('Password too short.', 'error');
      return;
    }

    // Role-based auth validation
    if (email === 'admin@leadflow.com' && password === 'password123') {
      onLogin({ email, name: 'LeadFlow Administrator', role: 'admin', avatarSeed: 'A' });
      addToast('Welcome back, Admin!', 'success');
    } else if (email === 'user@leadflow.com' && password === 'password123') {
      onLogin({ email, name: 'Sales Rep Demo', role: 'user', avatarSeed: 'U' });
      addToast('Logged in as User.', 'success');
    } else {
      // Dynamic sign in with a real email address
      const namePart = email.split('@')[0];
      const derivedName = namePart
        .split(/[\._\-]/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      
      const avatarSeed = namePart.charAt(0).toUpperCase() || 'U';
      
      onLogin({ 
        email, 
        name: derivedName, 
        role: customRole, 
        avatarSeed 
      });
      addToast(`Logged in as ${derivedName} (${customRole === 'admin' ? 'Admin' : 'Sales Rep'}).`, 'success');
    }
  };

  const loadDemoUser = (role) => {
    setEmail(role === 'admin' ? 'admin@leadflow.com' : 'user@leadflow.com');
    setPassword('password123');
    setCustomRole(role);
    setError('');
  };

  return (
    <div className="auth-container">
      <div className="glass-panel auth-card">
        <div className="auth-header">
          <div className="logo-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <h2 className="auth-title">LeadFlow CRM</h2>
          <p className="auth-subtitle">Enter your credentials to access your dashboard</p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              borderRadius: '8px',
              padding: '10px 14px',
              fontSize: '13px',
              color: '#ef4444',
              marginBottom: '20px',
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </span>
              <input
                type="email"
                className="form-control"
                placeholder="admin@leadflow.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-wrapper">
              <span className="input-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Access Role (For custom emails)</label>
            <div className="role-selector-tabs" style={{
              display: 'flex',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              padding: '4px',
              gap: '4px'
            }}>
              <button
                type="button"
                className={`role-tab ${customRole === 'admin' ? 'active' : ''}`}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  background: customRole === 'admin' ? 'var(--accent-gradient)' : 'transparent',
                  color: customRole === 'admin' ? '#fff' : 'var(--text-secondary)',
                  boxShadow: customRole === 'admin' ? '0 2px 8px rgba(79, 70, 229, 0.2)' : 'none',
                  transition: 'all 0.2s ease'
                }}
                onClick={() => setCustomRole('admin')}
              >
                Administrator
              </button>
              <button
                type="button"
                className={`role-tab ${customRole === 'user' ? 'active' : ''}`}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  background: customRole === 'user' ? 'var(--accent-gradient)' : 'transparent',
                  color: customRole === 'user' ? '#fff' : 'var(--text-secondary)',
                  boxShadow: customRole === 'user' ? '0 2px 8px rgba(79, 70, 229, 0.2)' : 'none',
                  transition: 'all 0.2s ease'
                }}
                onClick={() => setCustomRole('user')}
              >
                Sales Rep
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: '10px' }}>
            <span>Sign In</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" x2="3" y1="12" y2="12" />
            </svg>
          </button>
        </form>

        <div className="demo-credentials">
          <h4>Demo Accounts (Click to Fill)</h4>
          <p style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <button 
              type="button" 
              className="btn-secondary" 
              style={{ flex: 1, padding: '6px', fontSize: '12px' }}
              onClick={() => loadDemoUser('admin')}
            >
              Admin Demo
            </button>
            <button 
              type="button" 
              className="btn-secondary" 
              style={{ flex: 1, padding: '6px', fontSize: '12px' }}
              onClick={() => loadDemoUser('user')}
            >
              Sales Rep Demo
            </button>
          </p>
          <div style={{ marginTop: '10px', fontSize: '11px', lineHeight: '1.4' }}>
            <strong>Admin</strong>: has full CRUD capabilities.<br/>
            <strong>User</strong>: cannot Edit details or Delete leads.
          </div>
        </div>
      </div>
    </div>
  );
}
