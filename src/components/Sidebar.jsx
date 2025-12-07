import React from 'react'

export default function Sidebar({ currency, setCurrency, pageSize, setPageSize }) {
  return (
    <aside>
      <div className="brand" aria-label="Brand">
        <div className="logo">₹</div>
        <div>
          <div style={{fontSize:14}}>Restaurant Accounts</div>
          <div className="pill" style={{marginTop:6}}>Local • Demo</div>
        </div>
      </div>
      <nav aria-label="Sections">
        <a className="nav-btn" href="#dashboard">Dashboard</a>
        <a className="nav-btn" href="#form">Add / Edit Entry</a>
        <a className="nav-btn" href="#daily">Daily Sales</a>
        <a className="nav-btn" href="#entries">Entries</a>
        <a className="nav-btn" href="#reports">Monthly Report</a>
        <a className="nav-btn" href="#export">Import / Export</a>
      </nav>
      <div className="tools">
        <div className="row" style={{justifyContent:'space-between'}}>
          <span className="pill">Currency</span>
          <select value={currency} onChange={e=>setCurrency(e.target.value)} aria-label="Currency">
            <option value="BHD">BHD</option>
            <option value="USD">USD</option>
            <option value="SAR">SAR</option>
            <option value="AED">AED</option>
          </select>
        </div>
        <div className="row" style={{justifyContent:'space-between'}}>
          <span className="pill">Rows / page</span>
          <select value={pageSize} onChange={e=>setPageSize(Number(e.target.value))} aria-label="Rows per page">
            <option>10</option>
            <option>25</option>
            <option>50</option>
            <option>100</option>
          </select>
        </div>
      </div>
    </aside>
  )
}
