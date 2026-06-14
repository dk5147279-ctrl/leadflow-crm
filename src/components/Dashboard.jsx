import React, { useMemo } from 'react';

export default function Dashboard({ leads, onViewChange, onAddLeadClick }) {
  // Statistics Calculations
  const stats = useMemo(() => {
    const total = leads.length;
    const isNew = leads.filter(l => l.status === 'new').length;
    const contacted = leads.filter(l => l.status === 'contacted').length;
    const qualified = leads.filter(l => l.status === 'qualified').length;
    const converted = leads.filter(l => l.status === 'converted').length;
    
    // Calculate new metrics based on priority property
    const highPriority = leads.filter(l => l.priority === 'high').length;

    // Upcoming Follow-ups (leads with followup status OR nextFollowupDate set)
    const todayStr = new Date().toISOString().split('T')[0];
    const upcomingFollowups = leads.filter(l => 
      l.status === 'followup' || 
      (l.nextFollowupDate && l.nextFollowupDate >= todayStr)
    ).length;

    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : "0.0";

    // Pipeline Value (Revenue Potential) for open leads
    const revenuePotential = leads
      .filter(l => ['new', 'contacted', 'followup', 'qualified'].includes(l.status))
      .reduce((sum, l) => sum + (l.revenue || 0), 0);

    // Won Revenue
    const wonRevenue = leads
      .filter(l => l.status === 'converted')
      .reduce((sum, l) => sum + (l.revenue || 0), 0);

    let todayActivities = 0;
    leads.forEach(lead => {
      lead.history.forEach(hist => {
        if (hist.date && hist.date.startsWith(todayStr)) {
          todayActivities++;
        }
      });
    });

    const growthNew = "+12% this week";
    const growthContacted = "+5% this week";
    const growthConverted = "+18% this month";

    return { 
      total, 
      isNew, 
      contacted,
      qualified,
      converted, 
      growthNew, 
      growthContacted, 
      growthConverted,
      highPriority,
      upcomingFollowups,
      conversionRate,
      revenuePotential,
      wonRevenue,
      todayActivities
    };
  }, [leads]);

  // Aggregate Recent Activity from leads history
  const recentActivity = useMemo(() => {
    const activities = [];
    leads.forEach(lead => {
      lead.history.forEach(hist => {
        activities.push({
          leadId: lead.id,
          leadName: lead.name,
          company: lead.company,
          status: hist.status,
          date: hist.date,
          note: hist.note
        });
      });
    });

    // Sort by timestamp descending
    return activities
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
  }, [leads]);

  // Generate SVG Line Chart Path for Monthly Lead Growth
  const lineChartData = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const counts = [0, 0, 0, 0, 0, 0];

    leads.forEach(lead => {
      if (lead.createdDate) {
        const monthNum = parseInt(lead.createdDate.split('-')[1], 10);
        if (monthNum >= 1 && monthNum <= 6) {
          counts[monthNum - 1]++;
        }
      }
    });

    // Map counts to Y coordinates (SVG height: 160. Max count assumed around 10 to 15, scale dynamically)
    const maxVal = Math.max(...counts, 4); // avoid division by zero, min max of 4
    const height = 140;
    const width = 460;
    const paddingLeft = 40;
    const paddingRight = 20;
    const points = counts.map((count, index) => {
      const x = paddingLeft + (index * (width - paddingLeft - paddingRight) / (counts.length - 1));
      const y = 160 - (count * height / maxVal);
      return { x, y, val: count, month: months[index] };
    });

    // Build SVG Path string
    let pathD = "";
    let areaD = "";
    if (points.length > 0) {
      pathD = `M ${points[0].x} ${points[0].y}`;
      areaD = `M ${points[0].x} 160 L ${points[0].x} ${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        pathD += ` L ${points[i].x} ${points[i].y}`;
        areaD += ` L ${points[i].x} ${points[i].y}`;
      }
      areaD += ` L ${points[points.length - 1].x} 160 Z`;
    }

    return { points, pathD, areaD, maxVal };
  }, [leads]);

  // Donut chart calculations for statuses
  const statusDistribution = useMemo(() => {
    const categories = ['new', 'contacted', 'followup', 'qualified', 'converted', 'lost'];
    const colors = {
      new: '#3b82f6',
      contacted: '#06b6d4',
      followup: '#f59e0b',
      qualified: '#8b5cf6',
      converted: '#10b981',
      lost: '#6b7280'
    };

    const counts = categories.reduce((acc, cat) => {
      acc[cat] = leads.filter(l => l.status === cat).length;
      return acc;
    }, {});

    const total = leads.length || 1;
    let accumulatedAngle = 0;
    const radius = 60;
    const circumference = 2 * Math.PI * radius; // 377

    const segments = categories.map(cat => {
      const val = counts[cat];
      const pct = (val / total) * 100;
      const length = (pct / 100) * circumference;
      const offset = circumference - accumulatedAngle;
      accumulatedAngle += length;
      return {
        category: cat,
        count: val,
        percentage: pct.toFixed(1),
        strokeColor: colors[cat],
        strokeDash: `${length} ${circumference - length}`,
        strokeOffset: offset
      };
    });

    return segments;
  }, [leads]);

  return (
    <div className="app-panel">
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Dashboard Overview</h1>
          <p className="panel-subtitle">Here is the current performance status of your sales leads database.</p>
        </div>
        <div>
          <button className="btn-primary" onClick={onAddLeadClick}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" x2="12" y1="5" y2="19" />
              <line x1="5" x2="19" y1="12" y2="12" />
            </svg>
            <span>Add New Lead</span>
          </button>
        </div>
      </div>

      {/* Summary Stat Cards Grid */}
      <div className="stats-grid">
        {/* Card 1: Total Leads */}
        <div className="glass-card stat-card">
          <div className="stat-info">
            <span className="stat-label">Total Leads</span>
            <span className="stat-value">{stats.total}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <span>Active Directory</span>
            </span>
          </div>
          <div className="stat-icon-box total">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
        </div>

        {/* Card 2: New Leads */}
        <div className="glass-card stat-card">
          <div className="stat-info">
            <span className="stat-label">New Leads</span>
            <span className="stat-value">{stats.isNew}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <span>{stats.growthNew}</span>
            </span>
          </div>
          <div className="stat-icon-box new">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2" />
              <path d="M8 12h8" />
              <path d="M12 8v8" />
            </svg>
          </div>
        </div>

        {/* Card 3: Contacted Leads */}
        <div className="glass-card stat-card">
          <div className="stat-info">
            <span className="stat-label">Contacted</span>
            <span className="stat-value">{stats.contacted}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <span>{stats.growthContacted}</span>
            </span>
          </div>
          <div className="stat-icon-box contacted">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
        </div>

        {/* Card 4: Qualified Leads */}
        <div className="glass-card stat-card">
          <div className="stat-info">
            <span className="stat-label">Qualified Leads</span>
            <span className="stat-value">{stats.qualified}</span>
            <span className="stat-trend" style={{ color: 'var(--color-qualified)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Sales Ready</span>
            </span>
          </div>
          <div className="stat-icon-box" style={{ background: 'linear-gradient(135deg, #8b5cf6, #a78bfa)', boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              <path d="m14 10-4 4-2-2" />
            </svg>
          </div>
        </div>

        {/* Card 5: Converted Leads */}
        <div className="glass-card stat-card">
          <div className="stat-info">
            <span className="stat-label">Converted</span>
            <span className="stat-value">{stats.converted}</span>
            <span className="stat-trend up">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
              <span>{stats.growthConverted}</span>
            </span>
          </div>
          <div className="stat-icon-box converted">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>

        {/* Card 6: High Priority Leads */}
        <div className="colorful-card priority">
          <div className="stat-info">
            <span className="stat-label">High Priority Leads</span>
            <span className="stat-value">{stats.highPriority}</span>
            <span className="stat-trend">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" x2="12" y1="9" y2="13" />
                <line x1="12" x2="12.01" y1="17" y2="17" />
              </svg>
              <span>Action Required</span>
            </span>
          </div>
          <div className="stat-icon-box">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" x2="12" y1="9" y2="13" />
              <line x1="12" x2="12.01" y1="17" y2="17" />
            </svg>
          </div>
        </div>

        {/* Card 7: Revenue Potential (Pipeline Value) */}
        <div className="colorful-card conversion">
          <div className="stat-info">
            <span className="stat-label">Pipeline Value</span>
            <span className="stat-value" style={{ fontSize: '20px', margin: '4px 0 6px 0' }}>
              {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(stats.revenuePotential)}
            </span>
            <span className="stat-trend">
              <span>Won: {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(stats.wonRevenue)}</span>
            </span>
          </div>
          <div className="stat-icon-box">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" x2="12" y1="1" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
        </div>

        {/* Card 8: Upcoming Follow-ups */}
        <div className="colorful-card followup">
          <div className="stat-info">
            <span className="stat-label">Upcoming Follow-ups</span>
            <span className="stat-value">{stats.upcomingFollowups}</span>
            <span className="stat-trend">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>Schedules Pending</span>
            </span>
          </div>
          <div className="stat-icon-box">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
              <line x1="16" x2="16" y1="2" y2="6" />
              <line x1="8" x2="8" y1="2" y2="6" />
              <line x1="3" x2="21" y1="10" y2="10" />
            </svg>
          </div>
        </div>

        {/* Card 9: Conversion Rate */}
        <div className="colorful-card activities">
          <div className="stat-info">
            <span className="stat-label">Conversion Rate</span>
            <span className="stat-value">{stats.conversionRate}%</span>
            <span className="stat-trend">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20" />
                <path d="m19 12-7 7-7-7" />
              </svg>
              <span>Closed Ratio</span>
            </span>
          </div>
          <div className="stat-icon-box">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="m19 5-7 7-3-3-5 5" />
            </svg>
          </div>
        </div>
      </div>

      {/* Main Charts & Activities Grid */}
      <div className="dashboard-grid">
        {/* Left Side: Monthly Growth Chart */}
        <div className="glass-card chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Lead Acquisition Trends (Jan - Jun 2026)</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ display: 'inline-block', width: '8px', height: '8px', background: 'var(--color-primary)', borderRadius: '50%' }}></span>
              New Signups
            </span>
          </div>
          
          <svg className="svg-chart" viewBox="0 0 480 180" width="100%">
            <defs>
              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.25" />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            {[0, 1, 2, 3, 4].map((grid, idx) => {
              const y = 20 + (idx * 35);
              const gridLabel = Math.round(lineChartData.maxVal - (idx * lineChartData.maxVal / 4));
              return (
                <g key={idx}>
                  <line x1="40" y1={y} x2="460" y2={y} className="chart-grid-line" />
                  <text x="25" y={y + 4} textAnchor="end" style={{ fontSize: '10px', fill: 'var(--text-muted)' }}>{gridLabel}</text>
                </g>
              );
            })}

            {/* Area Path */}
            <path d={lineChartData.areaD} className="chart-area" />

            {/* Line Path */}
            <path d={lineChartData.pathD} className="chart-line" />

            {/* Data Points & Tooltips */}
            {lineChartData.points.map((pt, idx) => (
              <g key={idx} className="chart-point-group">
                <circle cx={pt.x} cy={pt.y} r="5" fill="var(--bg-secondary)" stroke="var(--color-primary)" strokeWidth="3" style={{ cursor: 'pointer' }} />
                {/* Value display */}
                <text x={pt.x} y={pt.y - 10} className="chart-label-text" style={{ fontWeight: '600', fill: 'var(--text-primary)' }}>{pt.val}</text>
                {/* X axis labels */}
                <text x={pt.x} y="174" className="chart-label-text">{pt.month}</text>
              </g>
            ))}
            
            {/* Base line */}
            <line x1="40" y1="160" x2="460" y2="160" stroke="var(--border-color)" strokeWidth="1" />
          </svg>
        </div>

        {/* Right Side: Lead Status Donut */}
        <div className="glass-card chart-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="chart-header" style={{ marginBottom: '14px' }}>
              <h3 className="chart-title">Lead Status Distribution</h3>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
              <svg width="150" height="150" viewBox="0 0 150 150">
                <circle cx="75" cy="75" r="60" fill="transparent" stroke="var(--border-color)" strokeWidth="12" />
                {statusDistribution.map((seg, idx) => (
                  <circle
                    key={idx}
                    cx="75"
                    cy="75"
                    r="60"
                    fill="transparent"
                    className="chart-donut-segment"
                    stroke={seg.strokeColor}
                    strokeDasharray={seg.strokeDash}
                    strokeDashoffset={seg.strokeOffset}
                    transform="rotate(-90 75 75)"
                    title={`${seg.category}: ${seg.count} (${seg.percentage}%)`}
                  />
                ))}
                {/* Center text */}
                <text x="75" y="72" textAnchor="middle" style={{ fontSize: '18px', fontWeight: '800', fill: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                  {leads.length}
                </text>
                <text x="75" y="88" textAnchor="middle" style={{ fontSize: '10px', fill: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Total Leads
                </text>
              </svg>
            </div>
          </div>

          <div className="donut-legend">
            {statusDistribution.slice(0, 4).map((seg, idx) => (
              <div key={idx} className="legend-item">
                <span className="legend-color" style={{ backgroundColor: seg.strokeColor }}></span>
                <span style={{ textTransform: 'capitalize', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {seg.category} ({seg.count})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Activity Feed & Quick Controls */}
      <div className="dashboard-grid" style={{ gridTemplateColumns: '1.2fr 1.8fr' }}>
        {/* Left Widget: Quick Shortcuts */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 className="chart-title" style={{ marginBottom: '18px' }}>CRM Direct Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button 
              className="sidebar-item-btn" 
              style={{ background: 'rgba(79, 70, 229, 0.05)', color: 'var(--color-primary)', border: '1px solid rgba(79, 70, 229, 0.1)', borderRadius: '10px' }}
              onClick={() => onViewChange('leads')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" x2="19" y1="8" y2="14" />
                <line x1="22" x2="16" y1="11" y2="11" />
              </svg>
              <span>Manage Leads Directory</span>
            </button>
            
            <button 
              className="sidebar-item-btn" 
              style={{ background: 'rgba(16, 185, 129, 0.05)', color: 'var(--color-success)', border: '1px solid rgba(16, 185, 129, 0.1)', borderRadius: '10px' }}
              onClick={() => onViewChange('reports')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
              <span>Download Performance CSV</span>
            </button>

            <button 
              className="sidebar-item-btn" 
              style={{ background: 'rgba(139, 92, 246, 0.05)', color: 'var(--color-qualified)', border: '1px solid rgba(139, 92, 246, 0.1)', borderRadius: '10px' }}
              onClick={() => onViewChange('analytics')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
              <span>View Interactive Analytics</span>
            </button>
          </div>
          
          <div style={{ marginTop: '24px', padding: '16px', background: 'var(--bg-primary)', borderRadius: '10px', fontSize: '13px', lineHeight: '1.5', border: '1px solid var(--border-color)' }}>
            <strong>💡 Protip</strong>: Maintain database health by updating statuses regularly. Leads with status <em>Converted</em> calculate directly into the sales commission models.
          </div>
        </div>

        {/* Right Widget: Recent Activity Feed */}
        <div className="glass-card activity-panel">
          <h3 className="chart-title" style={{ marginBottom: '18px' }}>Recent Sales Activity</h3>
          <div className="activity-list">
            {recentActivity.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No recent activity records found.
              </div>
            ) : (
              recentActivity.map((act, index) => (
                <div key={index} className="activity-item">
                  <div className="activity-avatar" style={{
                    backgroundColor: 
                      act.status === 'converted' ? 'rgba(16, 185, 129, 0.12)' :
                      act.status === 'lost' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(79, 70, 229, 0.12)',
                    color: 
                      act.status === 'converted' ? 'var(--color-success)' :
                      act.status === 'lost' ? 'var(--color-danger)' : 'var(--color-primary)'
                  }}>
                    {act.leadName.charAt(0)}
                  </div>
                  <div className="activity-details">
                    <div className="activity-text">
                      <strong>{act.leadName}</strong> ({act.company}) updated to <span className={`lead-status-badge status-${act.status}`} style={{ padding: '2px 6px', fontSize: '10px' }}>{act.status}</span>
                      <div style={{ color: 'var(--text-secondary)', marginTop: '4px', fontSize: '12px', fontStyle: 'italic' }}>
                        "{act.note || 'No notes left.'}"
                      </div>
                    </div>
                    <div className="activity-time">{act.date}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
