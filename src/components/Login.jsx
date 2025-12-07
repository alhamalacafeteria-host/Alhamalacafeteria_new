import React, { useState } from 'react'

const AUTH_KEY = 'restaurant_auth_v1'
const VALID_USER = 'admin'
const VALID_PASS = 'pass1234'

export default function Login({ onSuccess, toast }) {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [remember, setRemember] = useState(true)
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (u.trim() === VALID_USER && p.trim() === VALID_PASS) {
      setError('')
      if (remember) localStorage.setItem(AUTH_KEY, '1')
      toast(`Welcome, ${u}`)
      onSuccess()
    } else {
      setError('Invalid username or password')
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card" role="dialog" aria-labelledby="loginTitle" aria-modal="true">
        <h1 id="loginTitle">Sign in</h1>
        <div className="login-sub">Enter your credentials to access Restaurant Accounts</div>
        <form onSubmit={submit} autoComplete="on">
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" value={u} onChange={e=>setU(e.target.value)} placeholder="admin" required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type={show?'text':'password'} value={p} onChange={e=>setP(e.target.value)} placeholder="••••••••" required />
          </div>
          <div className="row" style={{justifyContent:'space-between', marginBottom:10}}>
            <label className="remember"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} /> Remember me</label>
            <button type="button" className="btn" onClick={()=>setShow(s=>!s)}>{show?'Hide':'Show'}</button>
          </div>
          <button type="submit" className="btn primary" style={{width:'100%'}}>Login</button>
          <div role="alert" className="error" style={{display:error? 'block':'none', marginTop:10}}>{error}</div>
        </form>
      </div>
    </div>
  )
}

export const isRemembered = () => localStorage.getItem(AUTH_KEY) === '1'
export const logout = () => localStorage.removeItem(AUTH_KEY)
