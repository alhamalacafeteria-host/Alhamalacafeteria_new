import React from 'react'

export default function Topbar({ q, setQ, onTheme, onRtl, onLogout, onClear, onNew }) {
  return (
    <header className="topbar" role="banner">
      <div className="search" role="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="18" height="18"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Quick search ( / )" aria-label="Search entries by description" />
      </div>
      <div className="toolbar">
        <button className="btn" onClick={onTheme} title="Toggle theme (T)">Theme</button>
        <button className="btn" onClick={onRtl} title="Toggle RTL (R)">RTL</button>
        <button className="btn" onClick={onLogout} title="Sign out">Logout</button>
        <button className="btn danger" onClick={onClear} title="Clear all data">Clear</button>
        <button className="btn primary" onClick={onNew} title="New entry (N)">New Entry</button>
      </div>
    </header>
  )
}
