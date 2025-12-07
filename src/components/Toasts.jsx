import React, { useCallback, useMemo, useState } from 'react'

export default function useToasts() {
  const [list, setList] = useState([])
  const push = useCallback((msg, type='ok') => {
    const id = String(Date.now()+Math.random())
    setList(l => [...l, { id, msg, type }])
    setTimeout(() => setList(l => l.filter(t => t.id !== id)), 2800)
  }, [])
  const View = useMemo(() => () => (
    <div className="toasts" aria-live="polite" aria-atomic="true">
      {list.map(t => (
        <div key={t.id} className={`toast${t.type==='error'?' error':t.type==='warn'?' warn':''}`}>{t.msg}</div>
      ))}
    </div>
  ), [list])
  return { push, View }
}
