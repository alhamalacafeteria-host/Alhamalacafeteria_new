import React, { useEffect, useMemo, useState } from 'react'
import Login, { isRemembered, logout } from './components/Login.jsx'
import Topbar from './components/Topbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import useLocalStorage from './hooks/useLocalStorage.js'
import useToasts from './components/Toasts.jsx'
import { fmtCurrency, toNumber } from './utils/format.js'

const STORAGE_KEY = 'restaurant_entries_v2'

export default function App(){
  const { push: toast, View: Toasts } = useToasts()
  const [entries, setEntries] = useLocalStorage(STORAGE_KEY, [])
  const [currency, setCurrency] = useLocalStorage('currency', 'BHD')
  const [theme, setTheme] = useLocalStorage('theme', 'dark')
  const [dir, setDir] = useLocalStorage('dir', 'ltr')

  const [filters, setFilters] = useState({ from:null, to:null, type:'All', account:'All', q:'' })
  const [sort, setSort] = useState({ by:'date', dir:'asc' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useLocalStorage('pageSize', 25)

  const [form, setForm] = useState({ id:'', date:'', type:'Income', account:'Cash', amount:'', description:'' })
  const [dailyDate, setDailyDate] = useState('')
  const [reportMonth, setReportMonth] = useState('')

  useEffect(()=>{ document.documentElement.setAttribute('data-theme', theme) }, [theme])
  useEffect(()=>{ document.documentElement.setAttribute('dir', dir) }, [dir])

  // defaults for dates
  useEffect(()=>{
    const today = new Date(); const yyyy = today.getFullYear(); const mm = String(today.getMonth()+1).padStart(2,'0'); const dd = String(today.getDate()).padStart(2,'0')
    setDailyDate(`${yyyy}-${mm}-${dd}`)
    setReportMonth(`${yyyy}-${mm}`)
  }, [])

  // keyboard shortcuts
  useEffect(()=>{
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault(); const el = document.getElementById('q'); if (el) el.focus()
      }
      if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='s') { e.preventDefault(); onSave() }
      if (e.key==='Escape') { onReset() }
      if (e.key.toLowerCase()==='n') { const el = document.getElementById('date'); if (el) el.focus() }
      if (e.key.toLowerCase()==='t') { setTheme(t=> t==='light'?'dark':'light') }
      if (e.key.toLowerCase()==='r') { setDir(d=> d==='rtl'?'ltr':'rtl') }
    }
    window.addEventListener('keydown', onKey)
    return ()=> window.removeEventListener('keydown', onKey)
  }, [])

  // helpers
  const sum = (list, pred) => list.filter(pred).reduce((a,x)=> a + toNumber(x.amount), 0)
  const fmt = (n) => fmtCurrency(n, currency)

  const filtered = useMemo(()=> entries.filter(e=>{
    const d = e.date ? new Date(e.date + 'T00:00:00') : null
    if (!d) return false
    if (filters.from && d < filters.from) return false
    if (filters.to && d > filters.to) return false
    if (filters.type !== 'All' && e.type !== filters.type) return false
    if (filters.account !== 'All' && e.account !== filters.account) return false
    if (filters.q && String(e.description||'').toLowerCase().includes(filters.q.toLowerCase()) === false) return false
    return true
  }), [entries, filters])

  const sorted = useMemo(()=>{
    const dir = sort.dir === 'asc' ? 1 : -1
    return filtered.slice().sort((a,b)=>{
      let va = a[sort.by], vb = b[sort.by]
      if (sort.by==='amount') { va = toNumber(va); vb = toNumber(vb) }
      return (va>vb?1:va<vb?-1:0) * dir
    })
  }, [filtered, sort])

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const start = (page-1) * pageSize
  const slice = sorted.slice(start, start + pageSize)

  useEffect(()=>{ if (page > pages) setPage(pages) }, [pages])

  // CRUD
  const onSave = () => {
    const amount = toNumber(form.amount)
    if (!form.date) return toast('Date is required','error')
    if (!amount || amount <= 0) return toast('Amount must be greater than 0','error')
    const payload = { ...form, amount }
    setEntries(prev => {
      const idx = prev.findIndex(x=> x.id === form.id)
      if (idx >= 0) { const next = prev.slice(); next[idx] = payload; return next }
      return [...prev, { ...payload, id: String(Date.now()) }]
    })
    setForm({ id:'', date:'', type:'Income', account:'Cash', amount:'', description:'' })
    toast('Entry saved')
  }
  const onReset = () => setForm({ id:'', date:'', type:'Income', account:'Cash', amount:'', description:'' })
  const onEdit = (id) => {
    const e = entries.find(x=> x.id === id); if (!e) return
    setForm({ ...e }); window.location.hash = '#form'; toast('Editing entry…','warn')
  }
  const onDuplicate = (id) => {
    const e = entries.find(x=> x.id === id); if (!e) return
    setEntries(prev => [...prev, { ...e, id: String(Date.now()) }])
    toast('Entry duplicated')
  }
  const onDelete = (id) => {
    if (!confirm('Delete this entry?')) return
    setEntries(prev => prev.filter(x=> x.id !== id))
    toast('Entry deleted','warn')
  }
  const onClearAll = () => {
    if (!confirm('Clear all saved entries?')) return
    setEntries([]); toast('All data cleared','warn')
  }

  // dashboard
  const totalIncome = sum(entries, x=>x.type==='Income')
  const totalExpense= sum(entries, x=>x.type==='Expense')
  const net = totalIncome - totalExpense
  const cashIncome = sum(entries, x=>x.type==='Income'&&x.account==='Cash')
  const cashExpense= sum(entries, x=>x.type==='Expense'&&x.account==='Cash')
  const benIncome  = sum(entries, x=>x.type==='Income'&&x.account==='Benefit')
  const benExpense = sum(entries, x=>x.type==='Expense'&&x.account==='Benefit')

  // daily
  const dailyList = entries.filter(e => e.date === dailyDate)
  const d_cashIncome = sum(dailyList, x=>x.type==='Income'&&x.account==='Cash')
  const d_benIncome  = sum(dailyList, x=>x.type==='Income'&&x.account==='Benefit')
  const d_totalSales = d_cashIncome + d_benIncome
  const d_cashExpense= sum(dailyList, x=>x.type==='Expense'&&x.account==='Cash')
  const d_benExpense = sum(dailyList, x=>x.type==='Expense'&&x.account==='Benefit')
  const d_net        = d_totalSales - (d_cashExpense + d_benExpense)

  // monthly
  const monthlyDays = useMemo(()=>{
    if (!reportMonth) return []
    const map = {}
    for (const e of entries) {
      if (e.date && e.date.startsWith(reportMonth)) {
        (map[e.date] ||= []).push(e)
      }
    }
    return Object.keys(map).sort().map(d => {
      const arr = map[d]
      const s = (pred) => arr.filter(pred).reduce((a,x)=> a + toNumber(x.amount), 0)
      const ci = s(x=>x.type==='Income'&&x.account==='Cash')
      const ce = s(x=>x.type==='Expense'&&x.account==='Cash')
      const bi = s(x=>x.type==='Income'&&x.account==='Benefit')
      const be = s(x=>x.type==='Expense'&&x.account==='Benefit')
      const sales = ci + bi
      const net = sales - (ce + be)
      return { d, ci, ce, bi, be, sales, net }
    })
  }, [entries, reportMonth])

  // Export / Import
  const download = (filename, content, mime='text/plain') => {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click()
    setTimeout(()=> URL.revokeObjectURL(url), 1000)
  }
  const exportJSON = () => { const list = filtered; download('entries.json', JSON.stringify(list, null, 2), 'application/json'); toast('Exported JSON') }
  const exportCSV = () => {
    const list = filtered
    const header = ['Date','Type','Account','Amount','Description']
    const rows = list.map(e => [e.date, e.type, e.account, e.amount, e.description||''])
    const esc = (s) => { s=String(s).replace(/"/g,'""'); return /[",\n]/.test(s)?`"${s}"`:s }
    const csv = [header.join(','), ...rows.map(r => r.map(esc).join(','))].join('\n')
    download('entries.csv', csv, 'text/csv'); toast('Exported CSV')
  }
  const exportDailyCSV = () => {
    if (!dailyDate) return toast('Pick a day first','error')
    const list = entries.filter(e=> e.date === dailyDate)
    const header = ['Date','Type','Account','Amount','Description']
    const rows = list.map(e => [e.date, e.type, e.account, e.amount, e.description||''])
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n')
    download(`daily_${dailyDate}.csv`, csv, 'text/csv'); toast('Exported day CSV')
  }
  const exportMonthlyCSV = () => {
    if (!reportMonth) return toast('Select month first','error')
    const list = entries.filter(e => e.date && e.date.startsWith(reportMonth))
    const byDay = {}
    for (const e of list) { (byDay[e.date] ||= []).push(e) }
    const days = Object.keys(byDay).sort()
    const header = ['Date','Cash Income','Cash Expense','Benefit Income','Benefit Expense','Total Daily Sales','Daily Net']
    const rows = days.map(d => {
      const arr = byDay[d]
      const s = (pred) => arr.filter(pred).reduce((a,x)=> a + toNumber(x.amount), 0)
      const ci = s(x=>x.type==='Income'&&x.account==='Cash')
      const ce = s(x=>x.type==='Expense'&&x.account==='Cash')
      const bi = s(x=>x.type==='Income'&&x.account==='Benefit')
      const be = s(x=>x.type==='Expense'&&x.account==='Benefit')
      const sales = ci + bi
      const net = sales - (ce + be)
      return [d, ci, ce, bi, be, sales, net]
    })
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n')
    download(`monthly_${reportMonth}.csv`, csv, 'text/csv'); toast('Exported monthly CSV')
  }
  const importJSON = async (file) => {
    if (!file) return toast('Choose a JSON file','error')
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      if (!Array.isArray(data)) throw new Error('Expected array')
      const sanitize = (e) => ({ id: e.id || String(Date.now()+Math.random()), date: e.date, type: e.type==='Expense'?'Expense':'Income', account: e.account==='Benefit'?'Benefit':'Cash', amount: toNumber(e.amount), description: e.description || '' })
      const cleaned = data.map(sanitize).filter(e => e.date && e.amount > 0)
      setEntries(prev => [...prev, ...cleaned])
      toast(`Imported ${cleaned.length} entr${cleaned.length===1?'y':'ies'}`)
    } catch (err) { toast('Failed to import: '+err.message,'error') }
  }

  // actions from Topbar
  const onTheme = () => setTheme(t=> t==='light'?'dark':'light')
  const onRtl = () => setDir(d=> d==='rtl'?'ltr':'rtl')
  const onLogout = () => { logout(); setPage(1); toast('Signed out','warn') }

  const remembered = isRemembered()

  return (
    <>
      {!remembered && (
        <Login onSuccess={()=>{}} toast={toast} />
      )}

      {remembered && (
        <>
          <Topbar
            q={filters.q}
            setQ={(q)=> setFilters(f=> ({...f, q}))}
            onTheme={onTheme}
            onRtl={onRtl}
            onLogout={onLogout}
            onClear={onClearAll}
            onNew={()=> document.getElementById('date')?.focus()}
          />

          <div className="app" role="application">
            <Sidebar currency={currency} setCurrency={setCurrency} pageSize={pageSize} setPageSize={setPageSize} />
            <main>
              {/* Dashboard */}
              <section id="dashboard" className="card">
                <div className="row" style={{justifyContent:'space-between', alignItems:'baseline', marginBottom:6}}>
                  <h2>Dashboard</h2>
                  <span className="sub">Auto-updated totals</span>
                </div>
                <div className="grid cols-3">
                  <div className="metric"><div className="label">Total Income</div><div className="value">{fmt(totalIncome)}</div></div>
                  <div className="metric"><div className="label">Total Expense</div><div className="value">{fmt(totalExpense)}</div></div>
                  <div className="metric"><div className="label">Net</div><div className="value">{fmt(net)}</div></div>
                </div>
                <div className="grid cols-2" style={{marginTop:10}}>
                  <div className="metric"><div className="label">Cash Income</div><div className="value">{fmt(cashIncome)}</div></div>
                  <div className="metric"><div className="label">Cash Expense</div><div className="value">{fmt(cashExpense)}</div></div>
                  <div className="metric"><div className="label">Benefit Income</div><div className="value">{fmt(benIncome)}</div></div>
                  <div className="metric"><div className="label">Benefit Expense</div><div className="value">{fmt(benExpense)}</div></div>
                </div>
              </section>

              {/* Form */}
              <section id="form" className="card">
                <div className="row" style={{justifyContent:'space-between', alignItems:'baseline', marginBottom:6}}>
                  <h2>Add / Edit Entry</h2>
                  <span className="sub">{form.id? 'Mode: Edit':'Mode: Add'}</span>
                </div>
                <form onSubmit={(e)=>{ e.preventDefault(); onSave() }} onReset={onReset}>
                  <input type="hidden" value={form.id||''} />
                  <div className="grid cols-2">
                    <div className="field"><label htmlFor="date">Date</label><input id="date" type="date" value={form.date} onChange={e=> setForm(f=> ({...f, date:e.target.value}))} required /></div>
                    <div className="field"><label htmlFor="type">Type</label><select id="type" value={form.type} onChange={e=> setForm(f=> ({...f, type:e.target.value}))}><option>Income</option><option>Expense</option></select></div>
                  </div>
                  <div className="grid cols-2" style={{marginTop:8}}>
                    <div className="field"><label htmlFor="account">Cash / Account</label><select id="account" value={form.account} onChange={e=> setForm(f=> ({...f, account:e.target.value}))}><option>Cash</option><option>Benefit</option></select></div>
                    <div className="field"><label htmlFor="amount">Amount</label><input id="amount" type="number" inputMode="decimal" min="0" step="0.001" value={form.amount} onChange={e=> setForm(f=> ({...f, amount:e.target.value}))} required /></div>
                  </div>
                  <div className="grid" style={{marginTop:8}}>
                    <div className="field"><label htmlFor="description">Description</label><textarea id="description" value={form.description} onChange={e=> setForm(f=> ({...f, description:e.target.value}))} placeholder="Optional description..."></textarea></div>
                  </div>
                  <div className="row" style={{marginTop:12, justifyContent:'flex-end'}}>
                    <button type="reset" className="btn">Reset</button>
                    <button type="submit" className="btn primary">Save</button>
                  </div>
                </form>
                <div className="sub" style={{marginTop:6}}>Shortcuts: <kbd>N</kbd> new, <kbd>Ctrl/Cmd+S</kbd> save, <kbd>Esc</kbd> reset</div>
              </section>

              {/* Daily */}
              <section id="daily" className="card">
                <div className="row" style={{justifyContent:'space-between', alignItems:'baseline', marginBottom:6}}>
                  <h2>Daily Sales</h2>
                  <div className="row">
                    <input type="date" value={dailyDate} onChange={e=> setDailyDate(e.target.value)} />
                    <button className="btn" onClick={()=>{ /* computed on render */ }}>Refresh</button>
                    <button className="btn" onClick={exportDailyCSV}>Export Day CSV</button>
                  </div>
                </div>
                <div className="grid cols-3">
                  <div className="metric"><div className="label">Cash Income</div><div className="value">{fmt(d_cashIncome)}</div></div>
                  <div className="metric"><div className="label">Benefit Income</div><div className="value">{fmt(d_benIncome)}</div></div>
                  <div className="metric"><div className="label">Total Daily Sales</div><div className="value">{fmt(d_totalSales)}</div></div>
                </div>
                <div className="grid cols-3" style={{marginTop:8}}>
                  <div className="metric"><div className="label">Cash Expense</div><div className="value">{fmt(d_cashExpense)}</div></div>
                  <div className="metric"><div className="label">Benefit Expense</div><div className="value">{fmt(d_benExpense)}</div></div>
                  <div className="metric"><div className="label">Daily Net</div><div className="value">{fmt(d_net)}</div></div>
                </div>
              </section>

              {/* Filter & Export */}
              <section id="export" className="card">
                <div className="row" style={{justifyContent:'space-between', alignItems:'baseline', marginBottom:6}}><h2>Filter & Export</h2></div>
                <div className="grid cols-3">
                  <div className="field"><label htmlFor="fromDate">From</label><input id="fromDate" type="date" onChange={e=> setFilters(f=> ({...f, from: e.target.value? new Date(e.target.value+'T00:00:00'): null}))} /></div>
                  <div className="field"><label htmlFor="toDate">To</label><input id="toDate" type="date" onChange={e=> setFilters(f=> ({...f, to: e.target.value? new Date(e.target.value+'T23:59:59'): null}))} /></div>
                  <div className="field"><label htmlFor="filterType">Type</label><select id="filterType" value={filters.type} onChange={e=> setFilters(f=> ({...f, type: e.target.value}))}><option>All</option><option>Income</option><option>Expense</option></select></div>
                </div>
                <div className="grid cols-3" style={{marginTop:8}}>
                  <div className="field"><label htmlFor="filterAccount">Account</label><select id="filterAccount" value={filters.account} onChange={e=> setFilters(f=> ({...f, account: e.target.value}))}><option>All</option><option>Cash</option><option>Benefit</option></select></div>
                  <div className="row" style={{alignItems:'flex-end'}}>
                    <button className="btn" onClick={()=> setPage(1)}>Apply Filters</button>
                    <button className="btn" onClick={()=> setFilters({ from:null, to:null, type:'All', account:'All', q: filters.q })}>Reset</button>
                  </div>
                  <div className="row" style={{alignItems:'flex-end'}}>
                    <button className="btn" onClick={exportJSON}>Export JSON</button>
                    <button className="btn" onClick={exportCSV}>Export CSV</button>
                    <button className="btn" title="Requires SheetJS (XLSX) library" onClick={()=>{ alert('Add SheetJS (XLSX) to enable .xlsx export. Falling back to CSV.'); exportCSV() }}>Export Excel (.xlsx)</button>
                    <span className="pill">XLSX library: {typeof window.XLSX==='undefined'? 'not loaded':'loaded'}</span>
                  </div>
                </div>
                <div style={{borderTop:'1px dashed var(--line)', margin:'10px 0'}}></div>
                <div className="row">
                  <div className="field"><label htmlFor="importFile">Import JSON</label><input id="importFile" type="file" accept="application/json" onChange={e=> importJSON(e.target.files?.[0])} /></div>
                </div>
              </section>

              {/* Entries */}
              <section id="entries" className="card">
                <div className="row" style={{justifyContent:'space-between', alignItems:'baseline', marginBottom:6}}>
                  <h2>Entries</h2>
                  <div className="row"><span className="sub">{sorted.length? `${sorted.length} entr${sorted.length===1?'y':'ies'}`: 'No entries yet'}</span></div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th><button className="btn" style={{padding:'6px 8px'}} onClick={()=> setSort(s=> ({ by:'date', dir: s.by==='date' && s.dir==='asc' ? 'desc': 'asc' }))}>Date</button></th>
                        <th><button className="btn" style={{padding:'6px 8px'}} onClick={()=> setSort(s=> ({ by:'type', dir: s.by==='type' && s.dir==='asc' ? 'desc': 'asc' }))}>Type</button></th>
                        <th><button className="btn" style={{padding:'6px 8px'}} onClick={()=> setSort(s=> ({ by:'account', dir: s.by==='account' && s.dir==='asc' ? 'desc': 'asc' }))}>Cash / Account</button></th>
                        <th><button className="btn" style={{padding:'6px 8px'}} onClick={()=> setSort(s=> ({ by:'amount', dir: s.by==='amount' && s.dir==='asc' ? 'desc': 'asc' }))}>Amount</button></th>
                        <th>Description</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.length === 0 && (
                        <tr><td colSpan="6" className="sub" style={{padding:16}}>No entries yet</td></tr>
                      )}
                      {slice.map(e => (
                        <tr key={e.id}>
                          <td>{e.date}</td>
                          <td><span className={`tag ${e.type==='Income'?'income':'expense'}`}>{e.type}</span></td>
                          <td><span className={`tag ${e.account==='Cash'?'cash':'benefit'}`}>{e.account}</span></td>
                          <td>{fmt(e.amount)}</td>
                          <td>{e.description||''}</td>
                          <td className="actions">
                            <button className="btn" style={{padding:'6px 8px'}} onClick={()=> onEdit(e.id)}>Edit</button>
                            <button className="btn" style={{padding:'6px 8px'}} onClick={()=> onDuplicate(e.id)}>Duplicate</button>
                            <button className="btn danger" style={{padding:'6px 8px'}} onClick={()=> onDelete(e.id)}>Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="row" style={{justifyContent:'space-between', marginTop:10}}>
                  <div className="sub">Showing <span>{slice.length? `${start+1}–${Math.min(start+pageSize, sorted.length)}` : '0–0'}</span></div>
                  <div className="row">
                    <button className="btn" onClick={()=> setPage(p=> Math.max(1, p-1))}>Prev</button>
                    <span className="pill">Page {page} / {pages}</span>
                    <button className="btn" onClick={()=> setPage(p=> Math.min(pages, p+1))}>Next</button>
                  </div>
                </div>
              </section>

              {/* Monthly */}
              <section id="reports" className="card">
                <div className="row" style={{justifyContent:'space-between', alignItems:'baseline', marginBottom:6}}>
                  <h2>Monthly Report</h2>
                  <div className="row">
                    <input type="month" value={reportMonth} onChange={e=> setReportMonth(e.target.value)} />
                    <button className="btn" onClick={()=>{ /* computed on render */ }}>Generate</button>
                    <button className="btn" onClick={exportMonthlyCSV}>Export CSV</button>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Cash Income</th>
                        <th>Cash Expense</th>
                        <th>Benefit Income</th>
                        <th>Benefit Expense</th>
                        <th>Total Daily Sales</th>
                        <th>Daily Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(!reportMonth || monthlyDays.length===0) && (
                        <tr><td colSpan="7" className="sub" style={{padding:16}}>{reportMonth? 'No entries for selected month':'Select a month to generate report'}</td></tr>
                      )}
                      {monthlyDays.map(r => (
                        <tr key={r.d}>
                          <td>{r.d}</td>
                          <td>{fmt(r.ci)}</td>
                          <td>{fmt(r.ce)}</td>
                          <td>{fmt(r.bi)}</td>
                          <td>{fmt(r.be)}</td>
                          <td>{fmt(r.sales)}</td>
                          <td>{fmt(r.net)}</td>
                        </tr>
                      ))}
                      {monthlyDays.length>0 && (
                        (()=>{
                          const t = monthlyDays.reduce((acc, x)=>({
                            ci: acc.ci+x.ci, ce: acc.ce+x.ce, bi: acc.bi+x.bi, be: acc.be+x.be, sales: acc.sales+x.sales, net: acc.net+x.net
                          }), {ci:0,ce:0,bi:0,be:0,sales:0,net:0})
                          return (
                            <tr>
                              <td><strong>Total</strong></td>
                              <td><strong>{fmt(t.ci)}</strong></td>
                              <td><strong>{fmt(t.ce)}</strong></td>
                              <td><strong>{fmt(t.bi)}</strong></td>
                              <td><strong>{fmt(t.be)}</strong></td>
                              <td><strong>{fmt(t.sales)}</strong></td>
                              <td><strong>{fmt(t.net)}</strong></td>
                            </tr>
                          )
                        })()
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <footer className="sub">Purpose: Track restaurant income & expenses, daily and monthly summaries, and export/import data.</footer>
            </main>
          </div>
        </>
      )}

      <Toasts />
    </>
  )
}
