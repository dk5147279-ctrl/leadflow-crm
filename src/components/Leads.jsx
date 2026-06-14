import React, { useState, useMemo, useEffect } from 'react';

export default function Leads({ 
  leads, 
  onAdd, 
  onEdit, 
  onDelete, 
  onBulkUpdate, 
  onBulkDelete, 
  currentUser, 
  addToast,
  preselectedLeadId,
  onClearPreselectedLead,
  initialModal,
  onClearInitialModal
}) {
  // Local state for search & filtering
  const [searchTerm, setSearchTerm] = useState('');
  const [searchField, setSearchField] = useState('name'); // 'name' | 'email' | 'company' | 'jobTitle'
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Local state for sorting
  const [sortField, setSortField] = useState('createdDate'); // 'name' | 'createdDate' | 'priority' | 'revenue' | 'nextFollowupDate'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'

  // Local state for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Selected Lead for Drawer / Modal Views
  const [selectedLead, setSelectedLead] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // 'add' | 'edit' | 'delete' | 'details' | 'bulkStatus' | 'bulkPriority' | 'bulkDelete'

  // Form State
  const initialFormState = {
    name: '',
    email: '',
    phone: '',
    company: '',
    jobTitle: '',
    source: 'Website',
    priority: 'low',
    nextFollowupDate: '',
    tags: '', // CSV string to be converted to array
    status: 'new',
    revenue: '',
    notes: ''
  };
  
  const [formValues, setFormValues] = useState(initialFormState);
  const [formErrors, setFormErrors] = useState({});

  // Multi-select Checkboxes state for Bulk Actions
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);

  // Priority ranks for custom sorting
  const priorityRanks = { high: 3, medium: 2, low: 1 };

  // 1. Filtered & Sorted Leads calculation
  const processedLeads = useMemo(() => {
    let result = [...leads];

    // Search query matching
    if (searchTerm.trim() !== '') {
      const query = searchTerm.toLowerCase();
      result = result.filter(lead => {
        const val = lead[searchField];
        return val && val.toLowerCase().includes(query);
      });
    }

    // Status filter
    if (statusFilter !== 'all') {
      result = result.filter(lead => lead.status === statusFilter);
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      result = result.filter(lead => lead.priority === priorityFilter);
    }

    // Source filter
    if (sourceFilter !== 'all') {
      result = result.filter(lead => lead.source === sourceFilter);
    }

    // Tags filter
    if (tagFilter.trim() !== '') {
      const qTag = tagFilter.toLowerCase().trim();
      result = result.filter(lead => 
        lead.tags && lead.tags.some(tag => tag.toLowerCase().includes(qTag))
      );
    }

    // Date filter
    if (dateFilter) {
      result = result.filter(lead => lead.createdDate === dateFilter);
    }

    // Sort operations
    result.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      // Custom priority ranking sort
      if (sortField === 'priority') {
        valA = priorityRanks[valA] || 0;
        valB = priorityRanks[valB] || 0;
      }
      // Numeric revenue sort
      else if (sortField === 'revenue') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
      }
      // String safety conversions
      else {
        valA = (valA || '').toString().toLowerCase();
        valB = (valB || '').toString().toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [leads, searchTerm, searchField, statusFilter, priorityFilter, sourceFilter, tagFilter, dateFilter, sortField, sortOrder]);

  // Derived Lead Sources list for filter dropdown
  const uniqueSources = useMemo(() => {
    const sources = leads.map(l => l.source).filter(Boolean);
    return [...new Set(sources)];
  }, [leads]);

  // Pagination bounds
  const totalPages = Math.max(Math.ceil(processedLeads.length / itemsPerPage), 1);
  const paginatedLeads = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return processedLeads.slice(startIndex, startIndex + itemsPerPage);
  }, [processedLeads, currentPage]);

  const handlePageChange = (pageNum) => {
    if (pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const handleResetForm = () => {
    setFormValues(initialFormState);
    setFormErrors({});
  };

  // Validation routines
  const validateForm = () => {
    const errors = {};
    if (!formValues.name.trim()) errors.name = 'Full Name is required.';
    if (!formValues.email.trim()) {
      errors.email = 'Email Address is required.';
    } else if (!/\S+@\S+\.\S+/.test(formValues.email)) {
      errors.email = 'Invalid Email syntax.';
    }
    if (!formValues.phone.trim()) errors.phone = 'Phone Number is required.';
    if (!formValues.company.trim()) errors.company = 'Company is required.';
    if (formValues.revenue !== '' && isNaN(formValues.revenue)) {
      errors.revenue = 'Revenue must be a valid number.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Modal actions
  const openAddModal = () => {
    if (currentUser.role !== 'admin') {
      addToast('Restricted. Admins only can create leads.', 'error');
      return;
    }
    handleResetForm();
    setActiveModal('add');
  };

  const openEditModal = (lead, e) => {
    if (e) e.stopPropagation();
    if (currentUser.role !== 'admin') {
      addToast('Restricted. Sales Reps cannot modify details.', 'error');
      return;
    }
    setSelectedLead(lead);
    setFormValues({
      name: lead.name || '',
      email: lead.email || '',
      phone: lead.phone || '',
      company: lead.company || '',
      jobTitle: lead.jobTitle || '',
      source: lead.source || 'Website',
      priority: lead.priority || 'low',
      nextFollowupDate: lead.nextFollowupDate || '',
      tags: lead.tags ? lead.tags.join(', ') : '',
      status: lead.status || 'new',
      revenue: lead.revenue !== undefined ? lead.revenue : '',
      notes: lead.notes || ''
    });
    setFormErrors({});
    setActiveModal('edit');
  };

  const openDeleteModal = (lead, e) => {
    if (e) e.stopPropagation();
    if (currentUser.role !== 'admin') {
      addToast('Restricted. Only admins can delete leads.', 'error');
      return;
    }
    setSelectedLead(lead);
    setActiveModal('delete');
  };

  const openDetailsDrawer = (lead) => {
    setSelectedLead(lead);
    setActiveModal('details');
  };

  // React-idiomatic navigation focus hooks
  useEffect(() => {
    if (preselectedLeadId) {
      const lead = leads.find(l => l.id === preselectedLeadId);
      if (lead) {
        setSearchField('name');
        setSearchTerm(lead.name);
        setSelectedLead(lead);
        setActiveModal('details');
        setCurrentPage(1);
      }
      if (onClearPreselectedLead) {
        onClearPreselectedLead();
      }
    }
  }, [preselectedLeadId, leads, onClearPreselectedLead]);

  useEffect(() => {
    if (initialModal === 'add') {
      openAddModal();
      if (onClearInitialModal) {
        onClearInitialModal();
      }
    }
  }, [initialModal, onClearInitialModal]);

  // Submit CRUD
  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const tagsArr = formValues.tags
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);

    onAdd({
      ...formValues,
      tags: tagsArr,
      revenue: parseFloat(formValues.revenue) || 0
    });
    setActiveModal(null);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const tagsArr = formValues.tags
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);

    onEdit(selectedLead.id, {
      ...formValues,
      tags: tagsArr,
      revenue: parseFloat(formValues.revenue) || 0
    });
    setActiveModal(null);
  };

  const handleDeleteConfirm = () => {
    onDelete(selectedLead.id);
    setActiveModal(null);
    setSelectedLeadIds(prev => prev.filter(id => id !== selectedLead.id));
  };

  // Checkbox interactions
  const handleToggleRow = (id, e) => {
    e.stopPropagation();
    setSelectedLeadIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    const paginatedIds = paginatedLeads.map(l => l.id);
    const allOnPageSelected = paginatedIds.every(id => selectedLeadIds.includes(id));
    if (allOnPageSelected) {
      setSelectedLeadIds(prev => prev.filter(id => !paginatedIds.includes(id)));
    } else {
      setSelectedLeadIds(prev => [...new Set([...prev, ...paginatedIds])]);
    }
  };

  // Bulk executions
  const handleApplyBulkStatus = (statusVal) => {
    if (currentUser.role !== 'admin') {
      addToast('Permission denied. Admins only.', 'error');
      return;
    }
    onBulkUpdate(selectedLeadIds, { status: statusVal });
    setSelectedLeadIds([]);
    setActiveModal(null);
  };

  const handleApplyBulkPriority = (priorityVal) => {
    if (currentUser.role !== 'admin') {
      addToast('Permission denied. Admins only.', 'error');
      return;
    }
    onBulkUpdate(selectedLeadIds, { priority: priorityVal });
    setSelectedLeadIds([]);
    setActiveModal(null);
  };

  const handleConfirmBulkDelete = () => {
    if (currentUser.role !== 'admin') {
      addToast('Permission denied. Admins only.', 'error');
      return;
    }
    onBulkDelete(selectedLeadIds);
    setSelectedLeadIds([]);
    setActiveModal(null);
  };

  return (
    <div className="app-panel">
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Leads Directory</h1>
          <p className="panel-subtitle">Manage, edit, search, and track sales prospects.</p>
        </div>
        <div className="action-buttons">
          <button className="btn-primary" onClick={openAddModal}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" x2="12" y1="5" y2="19" />
              <line x1="5" x2="19" y1="12" y2="12" />
            </svg>
            <span>Add New Lead</span>
          </button>
        </div>
      </div>

      <div className="leads-workspace">
        {/* Expanded Toolbar: Search, Filters */}
        <div className="glass-card leads-toolbar" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}>
          
          {/* Top row: Search inputs & Text filtering */}
          <div className="search-filter-box" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <div className="search-input-wrapper" style={{ flexGrow: 1, minWidth: '240px' }}>
              <svg className="search-control-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                className="search-control"
                placeholder={`Search by ${searchField}...`}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <select
              className="filter-select"
              value={searchField}
              onChange={(e) => setSearchField(e.target.value)}
              style={{ width: '150px' }}
            >
              <option value="name">Search Name</option>
              <option value="email">Search Email</option>
              <option value="company">Search Company</option>
              <option value="jobTitle">Search Job Title</option>
            </select>

            <input
              type="text"
              className="filter-date-input"
              placeholder="Filter by Tag..."
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setCurrentPage(1);
              }}
              style={{ width: '150px', padding: '8px 12px' }}
            />
          </div>

          {/* Bottom row: Dropdowns */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            {/* Status Dropdown */}
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              style={{ width: '150px' }}
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="followup">Follow Up</option>
              <option value="qualified">Qualified</option>
              <option value="converted">Converted</option>
              <option value="lost">Lost</option>
            </select>

            {/* Priority Dropdown */}
            <select
              className="filter-select"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setCurrentPage(1);
              }}
              style={{ width: '150px' }}
            >
              <option value="all">All Priorities</option>
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>

            {/* Source Dropdown */}
            <select
              className="filter-select"
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setCurrentPage(1);
              }}
              style={{ width: '150px' }}
            >
              <option value="all">All Sources</option>
              {uniqueSources.map(src => (
                <option key={src} value={src}>{src}</option>
              ))}
            </select>

            {/* Date filter */}
            <input
              type="date"
              className="filter-date-input"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setCurrentPage(1);
              }}
            />

            <div style={{ marginLeft: 'auto', fontSize: '13px', color: 'var(--text-secondary)' }}>
              Found <strong>{processedLeads.length}</strong> leads
            </div>
          </div>

        </div>

        {/* Lead Table Grid */}
        <div className="glass-panel leads-table-container">
          <table className="leads-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={paginatedLeads.length > 0 && paginatedLeads.every(l => selectedLeadIds.includes(l.id))}
                    onChange={handleToggleAll}
                    style={{ cursor: 'pointer' }}
                  />
                </th>
                <th className="sortable" onClick={() => handleSort('name')}>
                  Name / Title
                  <span className="sort-icon">
                    {sortField === 'name' ? (sortOrder === 'asc' ? '▲' : '▼') : '↕'}
                  </span>
                </th>
                <th>Company</th>
                <th className="sortable" onClick={() => handleSort('priority')}>
                  Priority
                  <span className="sort-icon">
                    {sortField === 'priority' ? (sortOrder === 'asc' ? '▲' : '▼') : '↕'}
                  </span>
                </th>
                <th className="sortable" onClick={() => handleSort('revenue')}>
                  Value
                  <span className="sort-icon">
                    {sortField === 'revenue' ? (sortOrder === 'asc' ? '▲' : '▼') : '↕'}
                  </span>
                </th>
                <th className="sortable" onClick={() => handleSort('nextFollowupDate')}>
                  Follow-up Date
                  <span className="sort-icon">
                    {sortField === 'nextFollowupDate' ? (sortOrder === 'asc' ? '▲' : '▼') : '↕'}
                  </span>
                </th>
                <th>Source</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedLeads.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No leads found matching your criteria.
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead) => (
                  <tr 
                    key={lead.id} 
                    onClick={() => openDetailsDrawer(lead)}
                    style={{ cursor: 'pointer' }}
                    className={selectedLeadIds.includes(lead.id) ? 'row-selected' : ''}
                  >
                    <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedLeadIds.includes(lead.id)}
                        onChange={(e) => handleToggleRow(lead.id, e)}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>
                    <td className="lead-name-cell">
                      <div>
                        <div style={{ fontWeight: '600' }}>{lead.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {lead.jobTitle || 'No Job Title'} • {lead.id}
                        </div>
                      </div>
                    </td>
                    <td>{lead.company}</td>
                    <td>
                      <span className={`priority-badge priority-${lead.priority || 'low'}`}>
                        {lead.priority || 'low'}
                      </span>
                    </td>
                    <td style={{ fontWeight: '600' }}>
                      {lead.revenue ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(lead.revenue) : '$0'}
                    </td>
                    <td style={{ fontSize: '13px', color: lead.nextFollowupDate ? 'inherit' : 'var(--text-muted)' }}>
                      {lead.nextFollowupDate || 'None'}
                    </td>
                    <td style={{ fontSize: '13px' }}>{lead.source}</td>
                    <td>
                      <span className={`lead-status-badge status-${lead.status}`}>
                        {lead.status === 'followup' ? 'Follow Up' : lead.status}
                      </span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="table-actions" style={{ justifyContent: 'center' }}>
                        <button className="action-icon-btn" title="View details" onClick={() => openDetailsDrawer(lead)}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>
                        
                        <button 
                          className="action-icon-btn edit" 
                          title="Edit lead" 
                          onClick={(e) => openEditModal(lead, e)}
                          disabled={currentUser.role !== 'admin'}
                          style={{ opacity: currentUser.role !== 'admin' ? 0.4 : 1, cursor: currentUser.role !== 'admin' ? 'not-allowed' : 'pointer' }}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>

                        <button 
                          className="action-icon-btn delete" 
                          title="Delete lead" 
                          onClick={(e) => openDeleteModal(lead, e)}
                          disabled={currentUser.role !== 'admin'}
                          style={{ opacity: currentUser.role !== 'admin' ? 0.4 : 1, cursor: currentUser.role !== 'admin' ? 'not-allowed' : 'pointer' }}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination bar */}
          <div className="pagination-container">
            <span className="pagination-info">
              Showing page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> (Total {processedLeads.length} leads)
            </span>
            <div className="pagination-buttons">
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  className={`pagination-btn ${currentPage === i + 1 ? 'active' : ''}`}
                  style={{ 
                    backgroundColor: currentPage === i + 1 ? 'var(--color-primary)' : 'var(--bg-secondary)', 
                    color: currentPage === i + 1 ? 'white' : 'var(--text-primary)',
                    borderColor: currentPage === i + 1 ? 'var(--color-primary)' : 'var(--border-color)'
                  }}
                  onClick={() => handlePageChange(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk actions bar overlay */}
      {selectedLeadIds.length > 0 && (
        <div className="glass-panel bulk-actions-panel" style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 95,
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.25)',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--color-primary)',
          borderRadius: '24px',
          animation: 'fadeIn 0.2s ease-in-out'
        }}>
          <span style={{ fontSize: '14px', fontWeight: '600' }}>
            {selectedLeadIds.length} lead(s) selected
          </span>
          
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button 
              className="btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '13px' }}
              onClick={() => setActiveModal('bulkStatus')}
            >
              Update Status
            </button>
            <button 
              className="btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '13px' }}
              onClick={() => setActiveModal('bulkPriority')}
            >
              Update Priority
            </button>
            <button 
              className="btn-danger" 
              style={{ padding: '6px 12px', fontSize: '13px', display: 'inline-flex', alignItems: 'center' }}
              onClick={() => setActiveModal('bulkDelete')}
              disabled={currentUser.role !== 'admin'}
            >
              Delete Selected
            </button>
            <button 
              className="btn-secondary" 
              style={{ padding: '6px 12px', fontSize: '13px', borderColor: 'transparent' }}
              onClick={() => setSelectedLeadIds([])}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* -------------------- DRAWERS & MODALS -------------------- */}

      {/* Details Side-Drawer */}
      {activeModal === 'details' && selectedLead && (
        <div className="drawer-overlay" onClick={() => setActiveModal(null)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3 className="drawer-title">Lead Profile Details</h3>
              <button className="drawer-close-btn" onClick={() => setActiveModal(null)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>

            <div className="drawer-body">
              {/* Profile Card Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', background: 'rgba(79, 70, 229, 0.03)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <div className="user-avatar" style={{ width: '48px', height: '48px', fontSize: '18px' }}>
                  {selectedLead.name.charAt(0)}
                </div>
                <div>
                  <h4 style={{ fontSize: '16px', fontWeight: '700' }}>{selectedLead.name}</h4>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '4px', flexWrap: 'wrap' }}>
                    <span className={`lead-status-badge status-${selectedLead.status}`}>
                      {selectedLead.status}
                    </span>
                    <span className={`priority-badge priority-${selectedLead.priority || 'low'}`}>
                      {selectedLead.priority || 'low'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Core Information Section */}
              <div>
                <h4 className="drawer-section-title">Contact & Company</h4>
                <div className="info-grid">
                  <div className="info-item">
                    <span className="info-label">Email Address</span>
                    <span className="info-value" style={{ wordBreak: 'break-all' }}>{selectedLead.email}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Phone Number</span>
                    <span className="info-value">{selectedLead.phone}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Company Name</span>
                    <span className="info-value">{selectedLead.company}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Job Title</span>
                    <span className="info-value">{selectedLead.jobTitle || 'N/A'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Lead Source</span>
                    <span className="info-value">{selectedLead.source || 'N/A'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Potential Value</span>
                    <span className="info-value" style={{ fontWeight: '600', color: 'var(--color-primary)' }}>
                      {selectedLead.revenue ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(selectedLead.revenue) : '$0'}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Next Follow-up</span>
                    <span className="info-value" style={{ color: selectedLead.nextFollowupDate ? 'inherit' : 'var(--text-muted)' }}>
                      {selectedLead.nextFollowupDate || 'None Scheduled'}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Lead Registered</span>
                    <span className="info-value">{selectedLead.createdDate}</span>
                  </div>
                </div>
              </div>

              {/* Tags Section */}
              <div>
                <h4 className="drawer-section-title">Tags</h4>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {selectedLead.tags && selectedLead.tags.length > 0 ? (
                    selectedLead.tags.map(tag => (
                      <span key={tag} className="lead-status-badge" style={{ background: 'rgba(79, 70, 229, 0.05)', color: 'var(--color-primary)', border: '1px solid rgba(79, 70, 229, 0.1)', textTransform: 'none' }}>
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No tags added.</span>
                  )}
                </div>
              </div>

              {/* Notes History */}
              <div>
                <h4 className="drawer-section-title">Current Summary Notes</h4>
                <div style={{ background: 'var(--bg-primary)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '13px', lineHeight: '1.5', fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                  "{selectedLead.notes || 'No overview notes written for this lead.'}"
                </div>
              </div>

              {/* Status Timeline History */}
              <div>
                <h4 className="drawer-section-title">Status Transition Timeline</h4>
                <div className="timeline-list">
                  {selectedLead.history && selectedLead.history.map((hist, idx) => (
                    <div className="timeline-item" key={idx}>
                      <span className={`timeline-dot ${idx === 0 ? 'active' : ''}`}></span>
                      <div className="timeline-header">
                        <span className="timeline-title" style={{ textTransform: 'capitalize' }}>
                          Status changed to <span className={`lead-status-badge status-${hist.status}`} style={{ padding: '1px 5px', fontSize: '9px' }}>{hist.status}</span>
                        </span>
                        <span className="timeline-time">{hist.date}</span>
                      </div>
                      <p className="timeline-desc">"{hist.note || 'No transaction commentary.'}"</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dates Footprint */}
              <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '16px', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                <span>Lead ID: {selectedLead.id}</span>
                <span>Last Updated: {selectedLead.lastUpdated || 'Never'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {activeModal === 'add' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Sales Lead</h3>
              <button className="modal-close-btn" onClick={() => setActiveModal(null)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="Jane Doe"
                      value={formValues.name}
                      onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                    />
                    {formErrors.name && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.name}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="jane.doe@company.com"
                      value={formValues.email}
                      onChange={(e) => setFormValues({ ...formValues, email: e.target.value })}
                    />
                    {formErrors.email && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.email}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone Number *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="+1 (555) 123-4567"
                      value={formValues.phone}
                      onChange={(e) => setFormValues({ ...formValues, phone: e.target.value })}
                    />
                    {formErrors.phone && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.phone}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Company Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="Acme Corp"
                      value={formValues.company}
                      onChange={(e) => setFormValues({ ...formValues, company: e.target.value })}
                    />
                    {formErrors.company && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.company}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Job Title</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="Director of Operations"
                      value={formValues.jobTitle}
                      onChange={(e) => setFormValues({ ...formValues, jobTitle: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Lead Source</label>
                    <select
                      className="form-control form-control-select"
                      value={formValues.source}
                      onChange={(e) => setFormValues({ ...formValues, source: e.target.value })}
                    >
                      <option value="Website">Website Form</option>
                      <option value="LinkedIn">LinkedIn Outreach</option>
                      <option value="Referral">Client Referral</option>
                      <option value="Webinar">Webinar Attendee</option>
                      <option value="Cold Outreach">Cold Outreach</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Priority Level</label>
                    <select
                      className="form-control form-control-select"
                      value={formValues.priority}
                      onChange={(e) => setFormValues({ ...formValues, priority: e.target.value })}
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Deal Value Potential ($)</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="e.g. 50000"
                      value={formValues.revenue}
                      onChange={(e) => setFormValues({ ...formValues, revenue: e.target.value })}
                    />
                    {formErrors.revenue && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.revenue}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Next Follow-up Date</label>
                    <input
                      type="date"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      value={formValues.nextFollowupDate}
                      onChange={(e) => setFormValues({ ...formValues, nextFollowupDate: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tags (separated by comma)</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="e.g. Enterprise, Tech, SaaS"
                      value={formValues.tags}
                      onChange={(e) => setFormValues({ ...formValues, tags: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Lead Status</label>
                  <select
                    className="form-control form-control-select"
                    value={formValues.status}
                    onChange={(e) => setFormValues({ ...formValues, status: e.target.value })}
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="followup">Follow Up</option>
                    <option value="qualified">Qualified</option>
                    <option value="converted">Converted</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: '0' }}>
                  <label className="form-label">Activity Notes</label>
                  <textarea
                    className="form-control"
                    style={{ paddingLeft: '14px', height: '90px', resize: 'none' }}
                    placeholder="Enter introductory context, logs, or status remarks here..."
                    value={formValues.notes}
                    onChange={(e) => setFormValues({ ...formValues, notes: e.target.value })}
                  ></textarea>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={handleResetForm}>Reset Fields</button>
                <button type="button" className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ width: 'auto' }}>Create Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Lead Modal */}
      {activeModal === 'edit' && selectedLead && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Lead: {selectedLead.id}</h3>
              <button className="modal-close-btn" onClick={() => setActiveModal(null)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      value={formValues.name}
                      onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                    />
                    {formErrors.name && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.name}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      value={formValues.email}
                      onChange={(e) => setFormValues({ ...formValues, email: e.target.value })}
                    />
                    {formErrors.email && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.email}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone Number *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      value={formValues.phone}
                      onChange={(e) => setFormValues({ ...formValues, phone: e.target.value })}
                    />
                    {formErrors.phone && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.phone}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Company Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      value={formValues.company}
                      onChange={(e) => setFormValues({ ...formValues, company: e.target.value })}
                    />
                    {formErrors.company && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.company}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Job Title</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      value={formValues.jobTitle}
                      onChange={(e) => setFormValues({ ...formValues, jobTitle: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Lead Source</label>
                    <select
                      className="form-control form-control-select"
                      value={formValues.source}
                      onChange={(e) => setFormValues({ ...formValues, source: e.target.value })}
                    >
                      <option value="Website">Website Form</option>
                      <option value="LinkedIn">LinkedIn Outreach</option>
                      <option value="Referral">Client Referral</option>
                      <option value="Webinar">Webinar Attendee</option>
                      <option value="Cold Outreach">Cold Outreach</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Priority Level</label>
                    <select
                      className="form-control form-control-select"
                      value={formValues.priority}
                      onChange={(e) => setFormValues({ ...formValues, priority: e.target.value })}
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Deal Value Potential ($)</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="e.g. 50000"
                      value={formValues.revenue}
                      onChange={(e) => setFormValues({ ...formValues, revenue: e.target.value })}
                    />
                    {formErrors.revenue && <span style={{ color: '#ef4444', fontSize: '11px' }}>{formErrors.revenue}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Next Follow-up Date</label>
                    <input
                      type="date"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      value={formValues.nextFollowupDate}
                      onChange={(e) => setFormValues({ ...formValues, nextFollowupDate: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Tags (separated by comma)</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ paddingLeft: '14px' }}
                      placeholder="e.g. Enterprise, Tech, SaaS"
                      value={formValues.tags}
                      onChange={(e) => setFormValues({ ...formValues, tags: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Lead Status</label>
                  <select
                    className="form-control form-control-select"
                    value={formValues.status}
                    onChange={(e) => setFormValues({ ...formValues, status: e.target.value })}
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="followup">Follow Up</option>
                    <option value="qualified">Qualified</option>
                    <option value="converted">Converted</option>
                    <option value="lost">Lost</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: '0' }}>
                  <label className="form-label">Activity Log Notes (Adding notes appends timeline)</label>
                  <textarea
                    className="form-control"
                    style={{ paddingLeft: '14px', height: '90px', resize: 'none' }}
                    placeholder="Provide details about this status shift or general progress update..."
                    value={formValues.notes}
                    onChange={(e) => setFormValues({ ...formValues, notes: e.target.value })}
                  ></textarea>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ width: 'auto' }}>Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Lead Confirmation Modal */}
      {activeModal === 'delete' && selectedLead && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-box small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ color: 'var(--color-danger)' }}>Delete Confirmation</h3>
              <button className="modal-close-btn" onClick={() => setActiveModal(null)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <div style={{ color: 'var(--color-danger)', background: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '50%' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <line x1="12" x2="12" y1="9" y2="13" />
                  <line x1="12" x2="12.01" y1="17" y2="17" />
                </svg>
              </div>
              <div>
                <p className="modal-confirm-text" style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                  Are you sure you want to delete this lead?
                </p>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  This will permanently wipe **{selectedLead.name}** and their transaction timeline logs. This action is irreversible.
                </p>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
              <button className="btn-danger" onClick={handleDeleteConfirm}>Yes, Delete Record</button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Status Update Modal */}
      {activeModal === 'bulkStatus' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-box small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Bulk Status Update</h3>
              <button className="modal-close-btn" onClick={() => setActiveModal(null)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '14px', marginBottom: '14px' }}>
                Set a new status for the <strong>{selectedLeadIds.length}</strong> selected lead(s):
              </p>
              <select id="bulkStatusSelect" className="form-control form-control-select">
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="followup">Follow Up</option>
                <option value="qualified">Qualified</option>
                <option value="converted">Converted</option>
                <option value="lost">Lost</option>
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
              <button className="btn-primary" style={{ width: 'auto' }} onClick={() => {
                const val = document.getElementById('bulkStatusSelect').value;
                handleApplyBulkStatus(val);
              }}>
                Apply to All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Priority Update Modal */}
      {activeModal === 'bulkPriority' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-box small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Bulk Priority Update</h3>
              <button className="modal-close-btn" onClick={() => setActiveModal(null)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '14px', marginBottom: '14px' }}>
                Set a new priority level for the <strong>{selectedLeadIds.length}</strong> selected lead(s):
              </p>
              <select id="bulkPrioritySelect" className="form-control form-control-select">
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
              <button className="btn-primary" style={{ width: 'auto' }} onClick={() => {
                const val = document.getElementById('bulkPrioritySelect').value;
                handleApplyBulkPriority(val);
              }}>
                Apply to All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {activeModal === 'bulkDelete' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-box small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title" style={{ color: 'var(--color-danger)' }}>Bulk Delete Confirmation</h3>
              <button className="modal-close-btn" onClick={() => setActiveModal(null)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" x2="6" y1="6" y2="18" />
                  <line x1="6" x2="18" y1="6" y2="18" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '14px', fontWeight: '600' }}>
                Are you sure you want to permanently delete these {selectedLeadIds.length} lead(s)?
              </p>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '8px' }}>
                This is a destructive action that cannot be undone. All logs, history notes, and transaction data for these leads will be deleted permanently.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setActiveModal(null)}>Cancel</button>
              <button className="btn-danger" onClick={handleConfirmBulkDelete}>Yes, Bulk Delete</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
