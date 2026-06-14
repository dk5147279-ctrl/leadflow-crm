import React, { useState, useMemo } from 'react';

export default function Pipeline({ leads, onUpdateStatus, currentUser, addToast, onViewLead }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const columns = [
    { id: 'new', label: 'New', color: 'var(--color-new)' },
    { id: 'contacted', label: 'Contacted', color: 'var(--color-contacted)' },
    { id: 'followup', label: 'Follow Up', color: 'var(--color-followup)' },
    { id: 'qualified', label: 'Qualified', color: 'var(--color-qualified)' },
    { id: 'converted', label: 'Converted', color: 'var(--color-converted)' },
    { id: 'lost', label: 'Lost', color: 'var(--color-lost)' }
  ];

  // Filter leads by search & priority filter
  const filteredLeads = useMemo(() => {
    return leads.filter(lead => {
      const matchesSearch = 
        lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (lead.jobTitle && lead.jobTitle.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesPriority = priorityFilter === 'all' || lead.priority === priorityFilter;

      return matchesSearch && matchesPriority;
    });
  }, [leads, searchTerm, priorityFilter]);

  // Group filtered leads by column status
  const groupedLeads = useMemo(() => {
    return columns.reduce((acc, col) => {
      acc[col.id] = filteredLeads.filter(l => l.status === col.id);
      return acc;
    }, {});
  }, [filteredLeads]);

  // Calculate sum of revenue for each column
  const columnRevenue = useMemo(() => {
    return columns.reduce((acc, col) => {
      acc[col.id] = filteredLeads
        .filter(l => l.status === col.id)
        .reduce((sum, l) => sum + (l.revenue || 0), 0);
      return acc;
    }, {});
  }, [filteredLeads]);

  // Drag and Drop handlers
  const handleDragStart = (e, leadId) => {
    if (currentUser.role !== 'admin') {
      e.preventDefault();
      addToast('Restricted. Only Admins can modify lead pipeline placement.', 'error');
      return;
    }
    e.dataTransfer.setData('text/plain', leadId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain');
    if (!leadId) return;

    const lead = leads.find(l => l.id === leadId);
    if (lead) {
      if (lead.status === targetStatus) return; // Unchanged
      onUpdateStatus(leadId, targetStatus, `Moved via Kanban Pipeline to ${targetStatus}`);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="app-panel" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Deals Pipeline</h1>
          <p className="panel-subtitle">Drag and drop leads between columns to update customer transaction states.</p>
        </div>
      </div>

      {/* Board Controls */}
      <div className="glass-card leads-toolbar" style={{ display: 'flex', gap: '14px', padding: '16px 20px', marginBottom: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="search-input-wrapper" style={{ flexGrow: 1, minWidth: '240px' }}>
          <svg className="search-control-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            className="search-control"
            placeholder="Search deals by name, company, or job title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="filter-select"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          style={{ width: '160px' }}
        >
          <option value="all">All Priorities</option>
          <option value="low">Low Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="high">High Priority</option>
        </select>

        <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Showing <strong>{filteredLeads.length}</strong> active pipeline deals
        </div>
      </div>

      {/* Kanban Board Container */}
      <div className="kanban-board" style={{
        display: 'flex',
        gap: '16px',
        overflowX: 'auto',
        flexGrow: 1,
        paddingBottom: '14px',
        alignItems: 'stretch'
      }}>
        {columns.map(col => {
          const cards = groupedLeads[col.id] || [];
          const totalVal = columnRevenue[col.id] || 0;
          return (
            <div
              key={col.id}
              className="kanban-column glass-panel"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              style={{
                flex: '1 0 280px',
                minWidth: '280px',
                maxWidth: '350px',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--bg-glass)',
                padding: '14px',
                borderRadius: '16px',
                borderTop: `4px solid ${col.color}`
              }}
            >
              {/* Column Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: '700', textTransform: 'capitalize' }}>
                    {col.label}
                  </h3>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Value: {formatCurrency(totalVal)}
                  </span>
                </div>
                <span style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  fontWeight: '600'
                }}>
                  {cards.length}
                </span>
              </div>

              {/* Cards list */}
              <div className="kanban-cards-list" style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                flexGrow: 1,
                overflowY: 'auto',
                minHeight: '200px'
              }}>
                {cards.length === 0 ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100px',
                    border: '2px dashed var(--border-color)',
                    borderRadius: '12px',
                    color: 'var(--text-muted)',
                    fontSize: '12px',
                    textAlign: 'center',
                    padding: '10px'
                  }}>
                    Drag leads here
                  </div>
                ) : (
                  cards.map(lead => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, lead.id)}
                      onClick={() => onViewLead(lead.id)}
                      className="glass-card kanban-card"
                      style={{
                        padding: '14px',
                        background: 'var(--bg-secondary)',
                        borderRadius: '12px',
                        border: '1px solid var(--border-color)',
                        cursor: currentUser.role === 'admin' ? 'grab' : 'pointer',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>
                          {lead.id}
                        </span>
                        <span className={`priority-badge priority-${lead.priority || 'low'}`} style={{ transform: 'scale(0.85)', transformOrigin: 'top right' }}>
                          {lead.priority || 'low'}
                        </span>
                      </div>

                      <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '2px', color: 'var(--text-primary)' }}>
                        {lead.name}
                      </h4>
                      <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                        {lead.jobTitle ? `${lead.jobTitle} at ` : ''}{lead.company}
                      </p>

                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '10px' }}>
                        {lead.tags && lead.tags.slice(0, 2).map(tag => (
                          <span key={tag} className="lead-status-badge" style={{ background: 'rgba(79, 70, 229, 0.05)', color: 'var(--color-primary)', border: '1px solid rgba(79, 70, 229, 0.1)', textTransform: 'none', fontSize: '9px', padding: '1px 4px' }}>
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '8px', fontSize: '12px' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                          Value:
                        </span>
                        <strong style={{ color: 'var(--color-primary)' }}>
                          {formatCurrency(lead.revenue || 0)}
                        </strong>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
