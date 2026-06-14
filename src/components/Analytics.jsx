import React, { useMemo, useState } from 'react';

export default function Analytics({ leads }) {
  const [metricTab, setMetricTab] = useState('count'); // 'count' | 'revenue'

  // KPI Calculations
  const kpis = useMemo(() => {
    const total = leads.length;
    const converted = leads.filter(l => l.status === 'converted').length;
    const qualified = leads.filter(l => l.status === 'qualified').length;
    const lost = leads.filter(l => l.status === 'lost').length;
    
    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : "0.0";
    const lossRate = total > 0 ? ((lost / total) * 100).toFixed(1) : "0.0";

    // Sum active open pipeline deal value
    const pipelineRevenue = leads
      .filter(l => ['new', 'contacted', 'followup', 'qualified'].includes(l.status))
      .reduce((sum, l) => sum + (l.revenue || 0), 0);

    // Calculate Average Sales Cycle (Days from new to converted)
    let totalDays = 0;
    let conversionCount = 0;

    leads.forEach(lead => {
      if (lead.status === 'converted') {
        const newEvent = lead.history.find(h => h.status === 'new');
        const convertEvent = lead.history.find(h => h.status === 'converted');
        if (newEvent && convertEvent) {
          const dateNew = new Date(newEvent.date.split(' ')[0]);
          const dateConvert = new Date(convertEvent.date.split(' ')[0]);
          const diffTime = Math.abs(dateConvert - dateNew);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          totalDays += diffDays;
          conversionCount++;
        }
      }
    });

    const avgSalesCycle = conversionCount > 0 ? Math.round(totalDays / conversionCount) : "N/A";

    return { total, converted, qualified, conversionRate, lossRate, avgSalesCycle, pipelineRevenue };
  }, [leads]);

  // Aggregate monthly stats (counts vs revenue)
  const monthlyStats = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const counts = [0, 0, 0, 0, 0, 0];
    const revenue = [0, 0, 0, 0, 0, 0];

    leads.forEach(lead => {
      if (lead.createdDate) {
        const m = parseInt(lead.createdDate.split('-')[1], 10) - 1;
        if (m >= 0 && m < 6) {
          counts[m]++;
          revenue[m] += (lead.revenue || 0);
        }
      }
    });

    return { months, counts, revenue };
  }, [leads]);

  // Leads by Source Aggregation
  const sourceStats = useMemo(() => {
    const sourceMap = {};
    leads.forEach(lead => {
      const src = lead.source || 'Unknown';
      if (!sourceMap[src]) sourceMap[src] = 0;
      sourceMap[src]++;
    });

    // Convert to sorted array
    return Object.keys(sourceMap).map(src => ({
      source: src,
      count: sourceMap[src]
    })).sort((a, b) => b.count - a.count);
  }, [leads]);

  // SVG Line Chart coordinates for Monthly Growth Trend
  const growthChartData = useMemo(() => {
    const { counts, revenue, months } = monthlyStats;
    const isRev = metricTab === 'revenue';
    const dataList = isRev ? revenue : counts;
    const maxVal = Math.max(...dataList, isRev ? 50000 : 6);
    
    const height = 140;
    const width = 600;
    const padL = 60;
    const padR = 20;

    const points = dataList.map((val, i) => {
      const x = padL + (i * (width - padL - padR) / (dataList.length - 1));
      const y = 170 - (val * height / maxVal);
      return { x, y, val, month: months[i] };
    });

    let pathD = "";
    let areaD = "";
    if (points.length > 0) {
      pathD = `M ${points[0].x} ${points[0].y}`;
      areaD = `M ${points[0].x} 170 L ${points[0].x} ${points[0].y}`;
      for (let i = 1; i < points.length; i++) {
        pathD += ` L ${points[i].x} ${points[i].y}`;
        areaD += ` L ${points[i].x} ${points[i].y}`;
      }
      areaD += ` L ${points[points.length - 1].x} 170 Z`;
    }

    return { points, pathD, areaD, maxVal };
  }, [monthlyStats, metricTab]);

  // Leads by Source Bar Chart scaling
  const sourceChartData = useMemo(() => {
    const maxVal = Math.max(...sourceStats.map(s => s.count), 4);
    const height = 150;
    const width = 360;
    const padL = 40;
    const padR = 20;

    const bars = sourceStats.map((s, i) => {
      const x = padL + (i * (width - padL - padR) / Math.max(sourceStats.length, 1));
      const y = 180 - (s.count * height / maxVal);
      return { x, y, source: s.source, count: s.count, height: 180 - y };
    });

    return { bars, maxVal };
  }, [sourceStats]);

  // Status Distribution donut breakdown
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

    const total = leads.length || 1;
    let accumulatedAngle = 0;
    const radius = 60;
    const circumference = 2 * Math.PI * radius; // 377

    return categories.map(cat => {
      const val = leads.filter(l => l.status === cat).length;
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
  }, [leads]);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="app-panel">
      <div className="panel-header">
        <div>
          <h1 className="panel-title">Business Analytics</h1>
          <p className="panel-subtitle">Analyze key growth charts, sales source distribution, and pipeline value metrics.</p>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="stats-grid">
        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--color-success)' }}>
          <div className="stat-info">
            <span className="stat-label">Conversion Rate</span>
            <span className="stat-value" style={{ color: 'var(--color-success)' }}>{kpis.conversionRate}%</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Won Deals vs. Total</span>
          </div>
          <div className="stat-icon-box" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 14 4-4-4-4" />
              <path d="M4 20V4" />
              <path d="M4 14h12" />
            </svg>
          </div>
        </div>

        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
          <div className="stat-info">
            <span className="stat-label">Pipeline Value</span>
            <span className="stat-value" style={{ color: 'var(--color-primary)', fontSize: '20px', margin: '4px 0' }}>
              {formatCurrency(kpis.pipelineRevenue)}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Sum of active deals</span>
          </div>
          <div className="stat-icon-box" style={{ background: 'rgba(79, 70, 229, 0.12)', color: 'var(--color-primary)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" x2="12" y1="1" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
        </div>

        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--color-qualified)' }}>
          <div className="stat-info">
            <span className="stat-label">Sales Qualified</span>
            <span className="stat-value" style={{ color: 'var(--color-qualified)' }}>{kpis.qualified}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Awaiting proposals</span>
          </div>
          <div className="stat-icon-box" style={{ background: 'var(--color-info-bg)', color: 'var(--color-qualified)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 14 14" />
            </svg>
          </div>
        </div>

        <div className="glass-card stat-card" style={{ borderLeft: '4px solid var(--color-warning)' }}>
          <div className="stat-info">
            <span className="stat-label">Sales Cycle Avg</span>
            <span className="stat-value" style={{ color: 'var(--color-warning)' }}>
              {kpis.avgSalesCycle} {kpis.avgSalesCycle !== 'N/A' ? 'Days' : ''}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Avg days to close</span>
          </div>
          <div className="stat-icon-box" style={{ background: 'var(--color-warning-bg)', color: 'var(--color-warning)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" x2="12" y1="16" y2="12" />
              <line x1="12" x2="12.01" y1="8" y2="8" />
            </svg>
          </div>
        </div>
      </div>

      {/* Main Charts detail workspace */}
      <div className="dashboard-grid" style={{ gridTemplateColumns: '1.7fr 1.3fr', gap: '24px', marginBottom: '24px' }}>
        
        {/* Chart 1: Acquisition Trends */}
        <div className="glass-card chart-container" style={{ padding: '24px' }}>
          <div className="chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <h3 className="chart-title">Lead Acquisition & Deal Value Trends</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                className={`pagination-btn ${metricTab === 'count' ? 'active' : ''}`}
                style={{
                  backgroundColor: metricTab === 'count' ? 'var(--color-primary)' : 'var(--bg-secondary)',
                  color: metricTab === 'count' ? 'white' : 'var(--text-primary)',
                  fontSize: '12px', padding: '6px 12px'
                }}
                onClick={() => setMetricTab('count')}
              >
                Lead Count
              </button>
              <button 
                className={`pagination-btn ${metricTab === 'revenue' ? 'active' : ''}`}
                style={{
                  backgroundColor: metricTab === 'revenue' ? 'var(--color-primary)' : 'var(--bg-secondary)',
                  color: metricTab === 'revenue' ? 'white' : 'var(--text-primary)',
                  fontSize: '12px', padding: '6px 12px'
                }}
                onClick={() => setMetricTab('revenue')}
              >
                Revenue Value
              </button>
            </div>
          </div>

          <div style={{ marginTop: '20px' }}>
            <svg viewBox="0 0 620 200" width="100%" height="240">
              <defs>
                <linearGradient id="largeAreaGrad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 1, 2, 3, 4].map((grid, idx) => {
                const y = 30 + (idx * 35);
                const val = Math.round(growthChartData.maxVal - (idx * growthChartData.maxVal / 4));
                const label = metricTab === 'revenue' ? formatCurrency(val) : val;
                return (
                  <g key={idx}>
                    <line x1="60" y1={y} x2="600" y2={y} className="chart-grid-line" />
                    <text x="45" y={y + 4} textAnchor="end" style={{ fontSize: '9px', fill: 'var(--text-muted)' }}>{label}</text>
                  </g>
                );
              })}

              <path d={growthChartData.areaD} fill="url(#largeAreaGrad2)" />
              <path d={growthChartData.pathD} className="chart-line" />

              {growthChartData.points.map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.x} cy={pt.y} r="5" fill="var(--bg-secondary)" stroke="var(--color-primary)" strokeWidth="3" />
                  <text x={pt.x} y={pt.y - 12} className="chart-label-text" style={{ fontWeight: '600', fill: 'var(--text-primary)' }}>
                    {metricTab === 'revenue' ? formatCurrency(pt.val) : pt.val}
                  </text>
                  <text x={pt.x} y="190" className="chart-label-text" style={{ fontSize: '11px' }}>{pt.month}</text>
                </g>
              ))}

              <line x1="60" y1="170" x2="600" y2="170" stroke="var(--border-color)" strokeWidth="1" />
            </svg>
          </div>
        </div>

        {/* Chart 2: Status Breakdown */}
        <div className="glass-card chart-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
          <div>
            <h3 className="chart-title" style={{ marginBottom: '20px' }}>Lead Status Distribution</h3>
            
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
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
                  />
                ))}
                {/* Center text */}
                <text x="75" y="72" textAnchor="middle" style={{ fontSize: '18px', fontWeight: '800', fill: 'var(--text-primary)' }}>
                  {leads.length}
                </text>
                <text x="75" y="88" textAnchor="middle" style={{ fontSize: '10px', fill: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Total Cases
                </text>
              </svg>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {statusDistribution.map((seg, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: seg.strokeColor, marginRight: '8px' }}></span>
                <span style={{ textTransform: 'capitalize', flexGrow: 1, color: 'var(--text-secondary)' }}>
                  {seg.category === 'followup' ? 'Follow Up' : seg.category}
                </span>
                <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{seg.count} ({seg.percentage}%)</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Leads by Source Bar Chart */}
      <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr', gap: '24px' }}>
        
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 className="chart-title" style={{ marginBottom: '20px' }}>Leads by Sales Source</h3>
          
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div style={{ flexGrow: 1, minWidth: '320px' }}>
              <svg viewBox="0 0 380 210" width="100%" height="220">
                {/* Grid Lines */}
                {[0, 1, 2, 3, 4].map((grid, idx) => {
                  const y = 30 + (idx * 37.5);
                  const val = Math.round(sourceChartData.maxVal - (idx * sourceChartData.maxVal / 4));
                  return (
                    <g key={idx}>
                      <line x1="40" y1={y} x2="360" y2={y} className="chart-grid-line" />
                      <text x="25" y={y + 4} textAnchor="end" style={{ fontSize: '9px', fill: 'var(--text-muted)' }}>{val}</text>
                    </g>
                  );
                })}

                {/* Bars rendering */}
                {sourceChartData.bars.map((bar, idx) => {
                  const barWidth = 24;
                  return (
                    <g key={idx}>
                      <rect
                        x={bar.x + 10}
                        y={bar.y}
                        width={barWidth}
                        height={bar.height}
                        rx="4"
                        fill="var(--color-primary)"
                        style={{ opacity: 0.8 }}
                      />
                      <text x={bar.x + 22} y={bar.y - 8} className="chart-label-text" style={{ fontWeight: '600', fill: 'var(--text-primary)' }}>
                        {bar.count}
                      </text>
                      <text x={bar.x + 22} y="195" className="chart-label-text" style={{ fontSize: '9px', transform: 'rotate(-10deg)', transformOrigin: `${bar.x + 22}px 195px` }}>
                        {bar.source}
                      </text>
                    </g>
                  );
                })}

                <line x1="40" y1="180" x2="360" y2="180" stroke="var(--border-color)" strokeWidth="1" />
              </svg>
            </div>

            {/* Side breakdown list */}
            <div className="glass-panel" style={{ padding: '20px', minWidth: '240px', background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <h4 style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Source Yield Breakdown
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {sourceStats.map((s, idx) => {
                  const pct = leads.length > 0 ? ((s.count / leads.length) * 100).toFixed(1) : 0;
                  return (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{s.source}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{s.count} ({pct}%)</strong>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
