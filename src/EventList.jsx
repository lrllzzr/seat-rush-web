import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getEvents } from './api'

export default function EventList() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getEvents()
      .then(setEvents)
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="page"><div className="message error">{error}</div></div>
  if (!events) return <div className="page">불러오는 중...</div>

  return (
    <div className="page">
      <div className="hero">
        <p className="hero-kicker">CONCERT</p>
        <h1>지금 예매할 수 있는 공연</h1>
        <p>좌석을 고르면 5분 동안 선점됩니다. 1회 최대 4석까지 선택할 수 있어요.</p>
      </div>
      <h2 className="section-title">콘서트 <span>{events.length}</span></h2>
      {events.length === 0 ? (<p className="muted">등록된 콘서트가 없습니다.</p>) : (
        <ul className="event-list">
          {events.map((ev) =>
              <li key={ev.id}>
                <Link to={`/events/${ev.id}`}>
                  <div className={`poster tone-${ev.id % 4}`}>
                    <small>LIVE CONCERT</small>
                    <strong>{ev.name}</strong>
                  </div>
                  <div className="card-body">
                    <span className="card-title">{ev.name}</span>
                    <span className="card-cta">예매하기</span>
                  </div>
                </Link>
              </li>
          )}
        </ul>
      )}

    </div>
  )
}
