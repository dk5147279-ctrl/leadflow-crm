import React, { useMemo } from 'react';

export default function Reports({ leads, addToast }) {
  
  // 1. Monthly Summary Data
  const monthlyReport = useMemo(() => {
    const months = ["January", "February", "March", "April", "May", "June"];
    const records = months.map((m, idx) => ({
      month: m,
      monthNum: idx + 1,
      added: 0,
      converted: 0,
      lost: 0,
      revenue: 0
    }));

    leads.forEach(lead => {
      if (lead.createdDate) {
        const m = parseInt(lead.createdDate.split('-')[1], 10) - 1;
        if (m >= 0 && m < 6) {
          records[m].added++;
          if (lead.status === 'converted') {
            records[m].converted++;
            records[m].revenue += (lead.revenue || 0);
          } else if (lead.status === 'lost') {
            records[m].lost++;
          }
        }
      }
    });

    return records;
  }, [leads]);

  // 2. Company Yield Rates
  const companyReport = useMemo(() => {
    const companyStats = {};
    leads.forEach(lead => {
      if (!companyStats[lead.company]) {
        companyStats[lead.company] = { total: 0, converted: 0, lost: 0, value: 0 };
      }
      companyStats[lead.company].total++;
      companyStats[lead.company].value += (lead.revenue || 0);
      if (lead.status === 'converted') {
        companyStats[lead.company].converted++;
      } else if (lead.status === 'lost') {
        companyStats[lead.company].lost++;
      }
    });

    return Object.keys(companyStats).map(name => {
      const stats = companyStats[name];
      const rate = ((stats.converted / Math.max(stats.total, 1)) * 100).toFixed(0);
      return {
        companyName: name,
        totalLeads: stats.total,
        converted: stats.converted,
        lost: stats.lost,
        rate: `${rate}%`,
        pipelineValue: stats.value
      };
    }).sort((a, b) => b.totalLeads - a.totalLeads).slice(0, 8); // Top 8 companies
  }, [leads]);

  // 3. Export CSV Function
  const exportToCSV = () => {
    try {
      const headers = [
        "Lead ID", "Full Name", "Email Address", "Phone Number", 
        "Company Name", "Job Title", "Lead Source", "Priority Level", 
        "Deal Value Potential", "Next Follow-up Date", "Tags", 
        "Status", "Notes", "Created Date", "Last Updated"
      ];

      const rows = leads.map(lead => [
        lead.id,
        `"${lead.name.replace(/"/g, '""')}"`,
        lead.email,
        lead.phone,
        `"${lead.company.replace(/"/g, '""')}"`,
        `"${(lead.jobTitle || '').replace(/"/g, '""')}"`,
        lead.source || 'Website',
        lead.priority || 'low',
        lead.revenue || 0,
        lead.nextFollowupDate || '',
        `"${(lead.tags || []).join(';')}"`,
        lead.status,
        `"${(lead.notes || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
        lead.createdDate,
        lead.lastUpdated || ''
      ]);

      const csvContent = "data:text/csv;charset=utf-8," 
        + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `leadflow_crm_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      addToast("CSV Export downloaded successfully!", "success");
    } catch (e) {
      addToast("Failed to compile CSV file.", "error");
    }
  };

  // 4. Export Excel Function (Simulated via tab-delimited download with XLS extension)
  const exportToExcel = () => {
    try {
      const headers = [
        "Lead ID", "Full Name", "Email Address", "Phone Number", 
        "Company Name", "Job Title", "Lead Source", "Priority Level", 
        "Deal Value Potential", "Next Follow-up Date", "Tags", 
        "Status", "Notes", "Created Date", "Last Updated"
      ];

      const rows = leads.map(lead => [
        lead.id,
        lead.name,
        lead.email,
        lead.phone,
        lead.company,
        lead.jobTitle || '',
        lead.source || 'Website',
        lead.priority || 'low',
        lead.revenue || 0,
        lead.nextFollowupDate || '',
        (lead.tags || []).join(';'),
        lead.status,
        (lead.notes || '').replace(/\n/g, ' '),
        lead.createdDate,
        lead.lastUpdated || ''
      ]);

      const tsvContent = "data:application/vnd.ms-excel;charset=utf-8," 
        + [headers.join("\t"), ...rows.map(e => e.join("\t"))].join("\n");
      
      const encodedUri = encodeURI(tsvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `leadflow_crm_export_${new Date().toISOString().split('T')[0]}.xls`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      addToast("Excel XLS Export completed!", "success");
    } catch (e) {
      addToast("Failed to compile XLS file.", "error");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="app-panel printable-area">
      <div className="panel-header non-printable">
        <div>
          <h1 className="panel-title">Summary Reports</h1>
          <p className="panel-subtitle">Generate printable sheets and export corporate lead lists.</p>
        </div>
        <div className="action-buttons">
          <button className="btn-secondary" onClick={handlePrint} style={{ borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span>Print Report</span>
          </button>

          <button className="btn-secondary" onClick={exportToCSV}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>Export CSV</span>
          </button>
          
          <button className="btn-primary" onClick={exportToExcel}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Header displayed ONLY when printing */}
      <div className="printable-only" style={{ display: 'none', marginBottom: '30px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', borderBottom: '2px solid #333', paddingBottom: '10px' }}>
          LeadFlow CRM Enterprise Report
        </h1>
        <p style={{ fontSize: '14px', color: '#666', marginTop: '6px' }}>
          Export generated on {new Date().toLocaleDateString()} for active sales teams.
        </p>
      </div>

      <div className="reports-grid">
        {/* Table 1: Monthly Performance Report */}
        <div className="glass-panel report-summary-box" style={{ gridColumn: 'span 2' }}>
          <h3 className="report-summary-title">Monthly Acquisition & Conversion Deal Yield</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="leads-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Leads Acquired</th>
                  <th>Leads Converted</th>
                  <th>Leads Lost</th>
                  <th>Closed Won Value</th>
                  <th>Conversions / Losses Ratio</th>
                </tr>
              </thead>
              <tbody>
                {monthlyReport.map((row, idx) => {
                  const ratio = row.lost > 0 ? (row.converted / row.lost).toFixed(1) : row.converted;
                  return (
                    <tr key={idx}>
                      <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{row.month}</td>
                      <td>{row.added}</td>
                      <td style={{ color: 'var(--color-success)', fontWeight: '500' }}>{row.converted}</td>
                      <td style={{ color: 'var(--color-danger)', fontWeight: '500' }}>{row.lost}</td>
                      <td style={{ fontWeight: '600' }}>{formatCurrency(row.revenue)}</td>
                      <td>
                        {row.converted} : {row.lost} (Ratio: {ratio}x)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: Conversion Report by Company */}
        <div className="glass-panel report-summary-box" style={{ gridColumn: 'span 2' }}>
          <h3 className="report-summary-title">Lead Yield by Account Company (Top 8 Accounts)</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="leads-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>Total Leads Registered</th>
                  <th>Converted Deals</th>
                  <th>Lost Deals</th>
                  <th>Pipeline Deal Value</th>
                  <th>Yield Rate</th>
                </tr>
              </thead>
              <tbody>
                {companyReport.map((row, idx) => (
                  <tr key={idx}>
                    <td className="lead-name-cell">{row.companyName}</td>
                    <td>{row.totalLeads}</td>
                    <td style={{ color: 'var(--color-success)' }}>{row.converted}</td>
                    <td style={{ color: 'var(--color-danger)' }}>{row.lost}</td>
                    <td style={{ fontWeight: '600' }}>{formatCurrency(row.pipelineValue)}</td>
                    <td style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{row.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
