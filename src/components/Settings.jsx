import React, { useState, useMemo } from 'react';
import { sampleLeads } from '../utils/sampleData';

export default function Settings({ currentUser, onUpdateProfile, theme, onThemeToggle, addToast, leads = [], onUpdateLeads }) {
  const [activeSubTab, setActiveSubTab] = useState('profile');

  // Profile Form States
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [avatar, setAvatar] = useState(currentUser.avatarSeed || 'A');

  // Security Password Form States
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Notification Preference States
  const [notifyAdd, setNotifyAdd] = useState(true);
  const [notifyEdit, setNotifyEdit] = useState(true);
  const [notifyDelete, setNotifyDelete] = useState(true);

  const avatars = useMemo(() => {
    const defaults = ['A', 'B', 'C', 'D', 'E', 'F', 'U'];
    if (currentUser.avatarSeed && !defaults.includes(currentUser.avatarSeed)) {
      return [...defaults, currentUser.avatarSeed];
    }
    return defaults;
  }, [currentUser.avatarSeed]);

  const handleProfileSave = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      addToast('Profile name and email cannot be empty.', 'error');
      return;
    }
    onUpdateProfile({ name, email, avatarSeed: avatar });
    addToast('Profile details updated successfully!', 'success');
  };

  const handleSecuritySave = (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      addToast('Please fill in all password fields.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast('New passwords do not match.', 'error');
      return;
    }
    if (oldPassword !== 'password123') {
      addToast('Current password verified incorrectly.', 'error');
      return;
    }

    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    addToast('Security password updated! (Demo mode mock update)', 'success');
  };

  const handlePreferencesSave = (e) => {
    e.preventDefault();
    addToast('Notification preferences updated!', 'success');
  };

  const handleResetToDefault = () => {
    if (window.confirm("Are you sure you want to reset the leads database to the default 60 leads? Any custom leads will be lost.")) {
      onUpdateLeads(sampleLeads);
      addToast("Database reset to default 60 leads.", "success");
    }
  };

  const handlePurgeLeads = () => {
    if (window.confirm("WARNING: This will permanently wipe ALL lead records in the system. Are you absolutely sure?")) {
      onUpdateLeads([]);
      addToast("Database purged. All leads deleted.", "error");
    }
  };

  const handleBulkAddLeads = () => {
    const firstNames = ["James", "Mary", "John", "Patricia", "Robert", "Jennifer", "Michael", "Elizabeth", "William", "Linda", "David", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen"];
    const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin"];
    const companies = ["Alpha Corp", "Beta Solutions", "Gamma Industries", "Delta Services", "Epsilon Tech", "Zeta Logistics", "Eta Energy", "Theta Ventures", "Iota Systems", "Kappa Global"];
    const domains = ["alphacorp.com", "betasolutions.net", "gammaindustries.org", "deltaservices.com", "epsilontech.io", "zetalogistics.com", "etaenergy.net", "thetaventures.org", "iotasystems.io", "kappaglobal.com"];
    const statuses = ["new", "contacted", "followup", "qualified", "converted", "lost"];
    const jobTitles = ["VP of IT", "Operations Manager", "CFO", "Director of Product", "Senior Developer", "Procurement Officer", "Marketing Specialist"];
    const sources = ["LinkedIn", "Website Form", "Referral", "Webinar", "Cold Outreach"];
    const priorities = ["low", "medium", "high"];
    const tagOptions = ["Enterprise", "SaaS", "Partner", "Tech", "High Intent", "SMB"];
    
    const numericIds = leads.map(l => parseInt(l.id.replace('LF-', ''), 10));
    let nextNum = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1001;
    
    const generated = [];
    for (let i = 0; i < 50; i++) {
      const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
      const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
      const name = `${fn} ${ln}`;
      const compIdx = Math.floor(Math.random() * companies.length);
      const company = companies[compIdx];
      const email = `${fn.toLowerCase()}.${ln.toLowerCase()}@${domains[compIdx]}`;
      const phone = `+1 (555) ${Math.floor(100 + Math.random() * 900)}-${Math.floor(1000 + Math.random() * 9000)}`;
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const jobTitle = jobTitles[Math.floor(Math.random() * jobTitles.length)];
      const source = sources[Math.floor(Math.random() * sources.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      
      // Select 1-2 random tags
      const tags = [];
      const tagCount = 1 + Math.floor(Math.random() * 2);
      while (tags.length < tagCount) {
        const tag = tagOptions[Math.floor(Math.random() * tagOptions.length)];
        if (!tags.includes(tag)) tags.push(tag);
      }

      // Deal value between $10,000 and $250,000
      const revenue = Math.floor(2 + Math.random() * 48) * 5000;
      
      const month = Math.floor(1 + Math.random() * 6);
      const day = Math.floor(1 + Math.random() * 28);
      const createdDate = `2026-0${month}-${day < 10 ? '0' + day : day}`;
      const lastUpdated = `${createdDate} 10:00:00`;
      
      // Determine next followup date sometimes
      const nextFollowupDate = Math.random() > 0.4 ? `2026-06-${Math.floor(14 + Math.random() * 14)}` : '';

      const id = `LF-${nextNum++}`;
      generated.push({
        id,
        name,
        email,
        phone,
        company,
        status,
        jobTitle,
        source,
        priority,
        tags,
        revenue,
        nextFollowupDate,
        notes: `Inbound lead from campaign tracker. Interested in ${company} services.`,
        createdDate,
        lastUpdated,
        history: [
          { status: "new", date: `${createdDate} 10:00:00`, note: "Lead automatically generated from API webhook." }
        ]
      });
    }
    
    const updated = [...leads, ...generated];
    onUpdateLeads(updated);
    addToast("Successfully generated and appended 50 random mock leads!", "success");
  };

  return (
    <div className="app-panel">
      <div className="panel-header">
        <div>
          <h1 className="panel-title">System Settings</h1>
          <p className="panel-subtitle">Manage CRM themes, account profiles, and notifications.</p>
        </div>
      </div>

      <div className="settings-layout">
        {/* Left Side: Settings navigation subtabs */}
        <div className="glass-panel settings-nav" style={{ padding: '16px' }}>
          <button
            className={`settings-nav-btn ${activeSubTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('profile')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>My Account Profile</span>
          </button>
          
          <button
            className={`settings-nav-btn ${activeSubTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('security')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>Security & Credentials</span>
          </button>

          <button
            className={`settings-nav-btn ${activeSubTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('preferences')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>App Preferences</span>
          </button>

          <button
            className={`settings-nav-btn ${activeSubTab === 'database' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('database')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <ellipse cx="12" cy="5" rx="9" ry="3" />
              <path d="M3 5V19A9 3 0 0 0 21 19V5" />
              <path d="M3 12A9 3 0 0 0 21 12" />
            </svg>
            <span>Database Management</span>
          </button>
        </div>

        {/* Right Side: Tab Cards panels */}
        <div className="glass-panel settings-card">
          {/* SubTab 1: Profile */}
          {activeSubTab === 'profile' && (
            <form onSubmit={handleProfileSave}>
              <h3 className="settings-section-title">Edit Profile Information</h3>
              
              <div className="avatar-selector">
                <div className="avatar-preview-box">
                  {avatar}
                </div>
                <div>
                  <span className="form-label" style={{ marginBottom: '6px' }}>Select Avatar Letter</span>
                  <div className="avatar-options">
                    {avatars.map((av) => (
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
              </div>

              <div className="form-group">
                <label className="form-label">Full Account Name</label>
                <input
                  type="text"
                  className="form-control"
                  style={{ paddingLeft: '14px' }}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  style={{ paddingLeft: '14px' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                Save Account Profile
              </button>
            </form>
          )}

          {/* SubTab 2: Security */}
          {activeSubTab === 'security' && (
            <form onSubmit={handleSecuritySave}>
              <h3 className="settings-section-title">Change Account Password</h3>
              
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input
                  type="password"
                  className="form-control"
                  style={{ paddingLeft: '14px' }}
                  placeholder="••••••••"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-control"
                  style={{ paddingLeft: '14px' }}
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label className="form-label">Confirm New Password</label>
                <input
                  type="password"
                  className="form-control"
                  style={{ paddingLeft: '14px' }}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                Update Password
              </button>
            </form>
          )}

          {/* SubTab 3: Preferences */}
          {activeSubTab === 'preferences' && (
            <form onSubmit={handlePreferencesSave}>
              <h3 className="settings-section-title">App preferences</h3>
              
              {/* Theme Settings toggle widget */}
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)', marginBottom: '16px' }}>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: '600' }}>Dark Color Scheme Mode</h4>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Toggle dark background grids.</span>
                </div>
                <button
                  type="button"
                  className="theme-toggle-btn"
                  onClick={onThemeToggle}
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
              </div>

              {/* Notification Toggles */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '600', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Toast Notifications</h4>
                
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={notifyAdd}
                    onChange={(e) => setNotifyAdd(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)' }}
                  />
                  <span>Alert on Lead Creation successes</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={notifyEdit}
                    onChange={(e) => setNotifyEdit(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)' }}
                  />
                  <span>Alert on Lead details update modifications</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={notifyDelete}
                    onChange={(e) => setNotifyDelete(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)' }}
                  />
                  <span>Alert on Lead deletion purges</span>
                </label>
              </div>

              <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                Save Preferences
              </button>
            </form>
          )}

          {/* SubTab 4: Database Management */}
          {activeSubTab === 'database' && (
            <div>
              <h3 className="settings-section-title">Database Management</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.5' }}>
                Admin utilities to control, populate, and wipe the Leads Database. Useful for debugging and system demonstration scaling.
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* 1. Database Info Status */}
                <div style={{ background: 'rgba(79, 70, 229, 0.03)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '16px' }}>
                  <h4 style={{ fontSize: '14px', marginBottom: '6px', fontWeight: '600' }}>Database Status</h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    Total leads currently tracked in CRM: <strong style={{ color: 'var(--color-primary)', fontSize: '15px' }}>{leads.length}</strong>
                  </p>
                </div>

                {/* 2. Database Actions Panel */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                  
                  {/* Reset Button */}
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Restore Default Data</h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>Reset and seed database back to the default 60 leads.</p>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ borderColor: 'var(--color-primary)', color: 'var(--color-primary)', width: '100%', fontSize: '12px', padding: '8px' }}
                      onClick={handleResetToDefault}
                    >
                      Reset to 60 Leads
                    </button>
                  </div>

                  {/* Seed Button */}
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Bulk Generate Mock Data</h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>Add 50 randomized mock leads spread over the last 6 months.</p>
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ width: '100%', fontSize: '12px', padding: '8px' }}
                      onClick={handleBulkAddLeads}
                    >
                      Bulk Add 50 Leads
                    </button>
                  </div>

                  {/* Purge Button */}
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '4px', color: 'var(--color-danger)' }}>Purge Database</h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>Wipe all records in leads database. (Destructive action)</p>
                    </div>
                    <button
                      type="button"
                      className="btn-danger"
                      style={{ width: '100%', fontSize: '12px', padding: '8px' }}
                      onClick={handlePurgeLeads}
                    >
                      Purge All Records
                    </button>
                  </div>

                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
