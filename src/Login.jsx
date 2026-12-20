import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, signup } from './api'

// 로그인 / 회원가입. 로그인에 성공하면 서버가 준 JWT를 상위(App)로 넘긴다.
export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const isSignup = mode === 'signup'

  async function onSubmit(e) {
    e.preventDefault() // 폼 제출 시 페이지가 새로고침되는 것을 막는다
    const id = loginId.trim()
    if (!id || !password) return
    setError(null)
    setLoading(true)
    try {
      if (isSignup) {
        await signup(id, password) // 가입 후 바로 로그인
      }
      const { token, loginId: name } = await login(id, password)
      onLogin(token, name)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function switchMode(next) {
    setMode(next)
    setError(null)
  }

  return (
    <div className="login-page">
      <form className="card login-card" onSubmit={onSubmit}>
        <h1>{isSignup ? '회원가입' : '로그인'}</h1>
        <p className="muted">
          {isSignup ? '사용할 아이디와 비밀번호를 입력해 주세요.' : '아이디와 비밀번호를 입력해 주세요.'}
        </p>

        <label className="field">
          아이디
          <input value={loginId} onChange={(e) => setLoginId(e.target.value)} autoComplete="username" maxLength={50} required />
        </label>

        <label className="field">
          비밀번호
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={isSignup ? 4 : undefined}
            maxLength={72}
            required
          />
        </label>

        {error && <div className="message error">{error}</div>}

        <button className="primary" type="submit" disabled={loading}>
          {loading ? '처리 중...' : isSignup ? '가입하고 로그인' : '로그인'}
        </button>

        <p className="muted">
          {isSignup ? (
            <>이미 계정이 있나요? <a href="#" onClick={(e) => { e.preventDefault(); switchMode('login') }}>로그인</a></>
          ) : (
            <>계정이 없나요? <a href="#" onClick={(e) => { e.preventDefault(); switchMode('signup') }}>회원가입</a></>
          )}
        </p>
      </form>
    </div>
  )
}
