import { useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import EventList from './EventList'
import EventDetail from './EventDetail'
import Login from './Login'
import { TOKEN_KEY } from './api'

// JWT payload 의 exp(초)로 만료 여부만 확인한다. (서명 검증은 서버가 한다)
function isExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

function loadAuth() {
  const token = localStorage.getItem(TOKEN_KEY)
  const loginId = localStorage.getItem('loginId')
  if (token && loginId && !isExpired(token)) return { token, loginId }
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem('loginId')
  return null
}

// 라우팅: / (목록), /login, /events/:eventId (상세, 로그인 필요)
export default function App() {
  const [auth, setAuth] = useState(loadAuth)
  const navigate = useNavigate()
  const userId = auth?.loginId ?? ''

  function onLogin(token, loginId) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem('loginId', loginId)
    setAuth({ token, loginId })
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem('loginId')
    setAuth(null)
    navigate('/')
  }

  return (
    <>
      <nav className="topbar">
        <div className="topbar-inner">
          <Link className="logo" to="/">TICKET<em>ING</em></Link>
          <span className="topbar-menu">콘서트</span>
          {auth ? (
            <>
              <span className="topbar-login">{userId}</span>
              <button className="topbar-logout" onClick={logout}>로그아웃</button>
            </>
          ) : (
            <Link className="topbar-login" to="/login">로그인</Link>
          )}
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<EventList />} />
        <Route path="/login" element={<Login onLogin={onLogin} />} />
        <Route
          path="/events/:eventId"
          element={auth ? <EventDetail userId={userId} /> : <Navigate to="/login" replace />}
        />
      </Routes>
    </>
  )
}
