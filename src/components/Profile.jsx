import React, { useState, useMemo } from 'react';

export default function Profile({ currentUser, onUpdateProfile, addToast, leads }) {
  const [name, setName] = useState(currentUser.name || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [avatar, setAvatar] = useState(currentUser.avatarSeed || 'A');

  const avatars = useMemo(() => {
    const defaults = ['A', 'B', 'C', 'D', 'E', 'F', 'U'];
    if (currentUser.avatarSeed && !defaults.includes(currentUser.avatarSeed)) {
      return [...defaults, currentUser.avatarSeed];
    }
    return defaults;
  }, [currentUser.avatarSeed]);

  const personalStats = useMemo(() => {
    const total = leads.length;
    const converted = leads.filter(l => l.status === 'converted').length;
    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : '0.0';
    const totalValue = leads.reduce((sum, l) => sum + (l.revenue || 0), 0);
    const avgDeal = total > 0 ? Math.round(totalValue / total) : 0;

    return { total, converted, conversionRate, avgDeal };
  }, [leads]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      addToast('Profile name and email cannot be empty.', 'error');
      return;
    }
    onUpdateProfile({ name, email, avatarSeed: avatar });
    addToast('Profile details updated successfully!', 'success');
  };

  return (
    <div className="app-panel">
      <div className="panel-header">
        <div>
          <h1 className="panel-title">My Profile</h1>
          <p className="panel-subtitle">View and customize your account settings and performance metrics.</p>
        </div>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: '1.2fr 1.8fr', gap: '24px' }}>
        
        {/* Left Side: Avatar selector & account overview card */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
          <div className="user-avatar" style={{ width: '80px', height: '80px', fontSize: '32px', border: '3px solid var(--color-primary)' }}>
            {avatar}
          </div>
          
          <div style={{ textAlign: 'center' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700' }}>{currentUser.name}</h3>
            <span className="user-role-badge" style={{ marginTop: '4px' }}>
              {currentUser.role === 'admin' ? 'Administrator' : 'Sales Representative'}
            </span>
          </div>

          <div style={{ width: '100%', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <span className="form-label" style={{ marginBottom: '8px', textAlign: 'center' }}>Choose Avatar Initial</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {avatars.map(av => (
                <button
                  key={av}
                  type="button"
                  className={`avatar-opt-btn ${avatar === av ? 'active' : ''}`}
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    border: 'none',
                    background: avatar === av ? 'var(--accent-gradient)' : 'var(--bg-secondary)',
                    color: avatar === av ? 'white' : 'var(--text-primary)',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    boxShadow: avatar === av ? '0 2px 8px rgba(79, 70, 229, 0.3)' : 'none',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  onClick={() => setAvatar(av)}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          {/* User performance indicators */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Account Email</span>
              <span style={{ fontWeight: '500', color: 'var(--text-primary)' }}>{currentUser.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Role Permissions</span>
              <span style={{ fontWeight: '600', color: currentUser.role === 'admin' ? 'var(--color-danger)' : 'var(--color-primary)' }}>
                {currentUser.role === 'admin' ? 'Read/Write/Delete' : 'Read Only'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Account Details form and Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Form to update Name/Email */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Edit Account Details</h3>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group" style={{ marginBottom: '0' }}>
                <label className="form-label">Full Account Name</label>
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: '14px' }}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '0' }}>
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  style={{ paddingLeft: '14px' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ width: 'auto', alignSelf: 'flex-start', marginTop: '10px' }}>
                Update Profile Info
              </button>
            </form>
          </div>

          {/* Summary metrics for this user context */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Sales Yield Indicators</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
              
              <div style={{ background: 'rgba(79, 70, 229, 0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Total Managed Leads</span>
                <h4 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--color-primary)', marginTop: '4px' }}>
                  {personalStats.total}
                </h4>
              </div>

              <div style={{ background: 'rgba(16, 185, 129, 0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Deals Converted</span>
                <h4 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--color-success)', marginTop: '4px' }}>
                  {personalStats.converted}
                </h4>
              </div>

              <div style={{ background: 'rgba(6, 182, 212, 0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Conversion Ratio</span>
                <h4 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--color-info)', marginTop: '4px' }}>
                  {personalStats.conversionRate}%
                </h4>
              </div>

              <div style={{ background: 'rgba(139, 92, 246, 0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Average Value / Deal</span>
                <h4 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--color-qualified)', marginTop: '6px' }}>
                  {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(personalStats.avgDeal)}
                </h4>
              </div>

            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
