import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Leads from './components/Leads';
import Analytics from './components/Analytics';
import Reports from './components/Reports';
import Settings from './components/Settings';
import Pipeline from './components/Pipeline';
import Profile from './components/Profile';
import { sampleLeads } from './utils/sampleData';


export default function App() {
  // 1. Session state
  const [currentUser, setCurrentUser] = useState(() => {
    const savedSession = sessionStorage.getItem('leadflow_session');
    return savedSession ? JSON.parse(savedSession) : null;
  });

  // 2. Leads database state
  const [leads, setLeads] = useState(() => {
    const savedLeads = localStorage.getItem('leadflow_leads');
    if (savedLeads) {
      return JSON.parse(savedLeads);
    }
    // Seed sample data
    localStorage.setItem('leadflow_leads', JSON.stringify(sampleLeads));
    return sampleLeads;
  });

  // 3. Views / Routing state
  const [activeView, setActiveView] = useState('dashboard');

  // 4. Theme state (Light/Dark mode)
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('leadflow_theme');
    return savedTheme || 'dark'; // default to dark theme for gorgeous aesthetics
  });

  // 5. Toast Notifications state
  const [toasts, setToasts] = useState([]);

  // 6. Mobile sidebar drawer open/closed state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // 7. Navigation/Focus states
  const [preselectedLeadId, setPreselectedLeadId] = useState(null);
  const [initialModal, setInitialModal] = useState(null);

  // Sync theme attribute to HTML tag on change
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('leadflow_theme', theme);
  }, [theme]);

  // Toast helper
  const addToast = useCallback((text, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, text, type }]);
    
    // Auto remove toast after 4.5s
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Auth actions
  const handleLogin = (user) => {
    setCurrentUser(user);
    sessionStorage.setItem('leadflow_session', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('leadflow_session');
    setActiveView('dashboard');
  };

  const handleUpdateProfile = (profileData) => {
    const updated = { ...currentUser, ...profileData };
    setCurrentUser(updated);
    sessionStorage.setItem('leadflow_session', JSON.stringify(updated));
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Database CRUD: Add Lead
  const handleAddLead = (newLeadData) => {
    const dateStr = new Date().toISOString().split('T')[0];
    const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    // Generate new ID
    const numericIds = leads.map(l => parseInt(l.id.replace('LF-', ''), 10));
    const nextNum = numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1001;
    const newId = `LF-${nextNum}`;

    const newLead = {
      id: newId,
      name: newLeadData.name,
      email: newLeadData.email,
      phone: newLeadData.phone,
      company: newLeadData.company,
      status: newLeadData.status,
      notes: newLeadData.notes,
      createdDate: dateStr,
      lastUpdated: timestampStr,
      history: [
        {
          status: newLeadData.status,
          date: timestampStr,
          note: newLeadData.notes || `Lead created with status: ${newLeadData.status}`
        }
      ],
      jobTitle: newLeadData.jobTitle || '',
      source: newLeadData.source || 'Website',
      priority: newLeadData.priority || 'low',
      nextFollowupDate: newLeadData.nextFollowupDate || '',
      tags: newLeadData.tags || [],
      revenue: parseFloat(newLeadData.revenue) || 0
    };

    const updatedLeads = [newLead, ...leads];
    setLeads(updatedLeads);
    localStorage.setItem('leadflow_leads', JSON.stringify(updatedLeads));
    addToast(`Lead ${newId} (${newLead.name}) created successfully!`, 'success');
  };

  // Database CRUD: Edit Lead
  const handleEditLead = (leadId, updatedData) => {
    const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    const updatedLeads = leads.map(lead => {
      if (lead.id === leadId) {
        const isStatusChanged = lead.status !== updatedData.status;
        const newHistory = [...lead.history];

        if (isStatusChanged) {
          newHistory.unshift({
            status: updatedData.status,
            date: timestampStr,
            note: updatedData.notes || `Status altered from ${lead.status} to ${updatedData.status}`
          });
        } else if (updatedData.notes && updatedData.notes.trim() !== lead.notes) {
          newHistory.unshift({
            status: lead.status,
            date: timestampStr,
            note: `Comment logged: ${updatedData.notes}`
          });
        }

        return {
          ...lead,
          name: updatedData.name,
          email: updatedData.email,
          phone: updatedData.phone,
          company: updatedData.company,
          status: updatedData.status,
          notes: updatedData.notes || lead.notes,
          lastUpdated: timestampStr,
          history: newHistory,
          jobTitle: updatedData.jobTitle || '',
          source: updatedData.source || 'Website',
          priority: updatedData.priority || 'low',
          nextFollowupDate: updatedData.nextFollowupDate || '',
          tags: updatedData.tags || [],
          revenue: parseFloat(updatedData.revenue) || 0
        };
      }
      return lead;
    });

    setLeads(updatedLeads);
    localStorage.setItem('leadflow_leads', JSON.stringify(updatedLeads));
    addToast(`Lead ${leadId} updated successfully.`, 'success');
  };

  // Database CRUD: Update Status (Kanban / Pipeline Board)
  const handleUpdateLeadStatus = (leadId, newStatus, transactionNote) => {
    const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const updatedLeads = leads.map(lead => {
      if (lead.id === leadId) {
        const oldStatus = lead.status;
        if (oldStatus === newStatus) return lead;

        const newHistory = [
          {
            status: newStatus,
            date: timestampStr,
            note: transactionNote || `Status updated via Pipeline from ${oldStatus} to ${newStatus}`
          },
          ...lead.history
        ];

        return {
          ...lead,
          status: newStatus,
          lastUpdated: timestampStr,
          history: newHistory
        };
      }
      return lead;
    });

    setLeads(updatedLeads);
    localStorage.setItem('leadflow_leads', JSON.stringify(updatedLeads));
    addToast(`Lead status updated to ${newStatus}.`, 'success');
  };

  // Database CRUD: Delete Lead
  const handleDeleteLead = (leadId) => {
    const targetLead = leads.find(l => l.id === leadId);
    const updatedLeads = leads.filter(lead => lead.id !== leadId);
    
    setLeads(updatedLeads);
    localStorage.setItem('leadflow_leads', JSON.stringify(updatedLeads));
    addToast(`Lead ${leadId} (${targetLead ? targetLead.name : ''}) deleted permanently.`, 'error');
  };

  // Database CRUD: Bulk Update Leads
  const handleBulkUpdate = (leadIds, updatedFields) => {
    const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const updatedLeads = leads.map(lead => {
      if (leadIds.includes(lead.id)) {
        const isStatusChanged = updatedFields.status && lead.status !== updatedFields.status;
        const newHistory = [...lead.history];

        if (isStatusChanged) {
          newHistory.unshift({
            status: updatedFields.status,
            date: timestampStr,
            note: `Bulk status update to ${updatedFields.status}`
          });
        }

        return {
          ...lead,
          ...updatedFields,
          lastUpdated: timestampStr,
          history: newHistory
        };
      }
      return lead;
    });

    setLeads(updatedLeads);
    localStorage.setItem('leadflow_leads', JSON.stringify(updatedLeads));
    addToast(`Successfully updated ${leadIds.length} leads in bulk.`, 'success');
  };

  // Database CRUD: Bulk Delete Leads
  const handleBulkDelete = (leadIds) => {
    const updatedLeads = leads.filter(lead => !leadIds.includes(lead.id));
    setLeads(updatedLeads);
    localStorage.setItem('leadflow_leads', JSON.stringify(updatedLeads));
    addToast(`Successfully deleted ${leadIds.length} leads in bulk.`, 'error');
  };

  // Active view router switch
  const renderActiveView = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <Dashboard 
            leads={leads} 
            onViewChange={setActiveView}
            onAddLeadClick={() => {
              setInitialModal('add');
              setActiveView('leads');
            }}
          />
        );
      case 'leads':
        return (
          <Leads 
            leads={leads}
            onAdd={handleAddLead}
            onEdit={handleEditLead}
            onDelete={handleDeleteLead}
            onBulkUpdate={handleBulkUpdate}
            onBulkDelete={handleBulkDelete}
            currentUser={currentUser}
            addToast={addToast}
            preselectedLeadId={preselectedLeadId}
            onClearPreselectedLead={() => setPreselectedLeadId(null)}
            initialModal={initialModal}
            onClearInitialModal={() => setInitialModal(null)}
          />
        );
      case 'pipeline':
        return (
          <Pipeline 
            leads={leads}
            onUpdateStatus={handleUpdateLeadStatus}
            currentUser={currentUser}
            addToast={addToast}
            onViewLead={(leadId) => {
              setPreselectedLeadId(leadId);
              setActiveView('leads');
            }}
          />
        );
      case 'profile':
        return (
          <Profile 
            currentUser={currentUser}
            onUpdateProfile={handleUpdateProfile}
            addToast={addToast}
            leads={leads}
          />
        );
      case 'analytics':
        return <Analytics leads={leads} />;
      case 'reports':
        return <Reports leads={leads} addToast={addToast} />;
      case 'settings':
        return (
          <Settings 
            currentUser={currentUser}
            onUpdateProfile={handleUpdateProfile}
            theme={theme}
            onThemeToggle={toggleTheme}
            addToast={addToast}
            leads={leads}
            onUpdateLeads={(newLeads) => {
              setLeads(newLeads);
              localStorage.setItem('leadflow_leads', JSON.stringify(newLeads));
            }}
          />
        );
      default:
        return <Dashboard leads={leads} onViewChange={setActiveView} />;
    }
  };

  // If user session does not exist, force login screen
  if (!currentUser) {
    return (
      <>
        <Login onLogin={handleLogin} addToast={addToast} />
        {/* Toast stack overlay */}
        <div className="toast-container">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast-message ${toast.type}`}>
              <div className={`toast-icon-box ${toast.type}`}>
                {toast.type === 'success' && '✓'}
                {toast.type === 'error' && '✕'}
                {toast.type === 'warning' && '⚠'}
                {toast.type === 'info' && 'ℹ'}
              </div>
              <div className="toast-content">
                <div className="toast-text">{toast.text}</div>
              </div>
              <button className="toast-close-btn" onClick={() => removeToast(toast.id)}>×</button>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="app-container">
      {/* Drawer navigation */}
      <Sidebar 
        activeView={activeView} 
        onViewChange={setActiveView}
        currentUser={currentUser}
        onLogout={handleLogout}
        isOpen={isMobileSidebarOpen}
        setIsOpen={setIsMobileSidebarOpen}
      />

      {/* Primary view content pane */}
      <div className="app-content">
        <Header 
          activeView={activeView}
          theme={theme}
          onThemeToggle={toggleTheme}
          onMobileMenuToggle={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          currentUser={currentUser}
        />
        
        <main style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          {renderActiveView()}
        </main>
      </div>

      {/* Sliding toast alerts */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast-message ${toast.type}`}>
            <div className={`toast-icon-box ${toast.type}`}>
              {toast.type === 'success' && '✓'}
              {toast.type === 'error' && '✕'}
              {toast.type === 'warning' && '⚠'}
              {toast.type === 'info' && 'ℹ'}
            </div>
            <div className="toast-content">
              <div className="toast-text">{toast.text}</div>
            </div>
            <button className="toast-close-btn" onClick={() => removeToast(toast.id)}>×</button>
          </div>
        ))}
      </div>
    </div>
  );
}
