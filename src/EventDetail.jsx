import {Link, useParams} from 'react-router-dom'
import {useEffect, useMemo, useState} from "react";
import {
    cancelReservation,
    getEvents,
    getMyHolds,
    getMyReservations,
    getSeats,
    holdSeat,
    releaseSeat,
    reserve
} from './api'

const MAX_SELECT = 4

export default function EventDetail({userId}) {
    // 한 단계씩 만들고 화면에서 확인하세요.
    //
    // 1. 좌석 선택: selected state를 만들고, 클릭하면 넣고 다시 클릭하면 뺍니다. className도 바꿉니다. (최대 4석)
    // 2. 데이터 불러오기: useParams로 eventId를 꺼내고, useEffect에서 getEvents, getSeats를 호출해 가짜 데이터를 바꿉니다.
    // 3. 단계 나누기: step state(SELECT → PAY → DONE)를 만듭니다.
    // 4. 예약하기: 선택한 좌석을 holdSeat으로 선점하고 PAY로 넘어갑니다.
    // 5. 결제하기: reserve를 호출합니다. 취소하면 releaseSeat으로 풀어줍니다.
    // 6. 내 예매 내역: getMyReservations, cancelReservation을 연결합니다.

    const {eventId} = useParams();
    const [selected, setSelected] = useState([]);
    const [loading, setLoading] = useState(false);
    const [seats, setSeats] = useState([]);
    const [mine, setMine] = useState([]);
    const [message, setMessage] = useState(null) // { type, text }
    const [expiresAt, setExpiresAt] = useState({});
    const [event, setEvent] = useState(null);
    const [now, setNow] = useState(Date.now());

    // 화면을 그리고 나서 실행할거인데, 뒤의 []는 eventId가 바뀌면 다시 실행해라 뜻
    useEffect(() => {
        getSeats(eventId).then(setSeats);
        setEvent(null);
        getEvents().then((list) => {
            const found = list.find((s) => String(s.id) === String(eventId))
            if(found) setEvent(found);
        })
    }, [eventId]);

    useEffect(() => {
        getMyReservations(userId).then(setMine)
    }, [userId])

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [userId])

    useEffect(() => {
        getMyHolds(eventId, userId)
            .then((holds) => {
                setSelected(holds.map((r) => r.seatId))
                setExpiresAt(Object.fromEntries(
                    holds.map((r) => [r.seatId, Date.now() + r.expiresIn * 1000])))
            })
            .catch((e) => setMessage({type: 'error', text: e.message}))
    }, [eventId, userId])

    useEffect(() => {
        // expired 된 seatId 찾기
        const expired = selected.filter((s) => expiresAt[s] <= now);
        if(expired.length === 0) return
        setSelected((prev) => prev.filter((id) => !expired.includes(id)));
        setMessage({type: 'error', text: '선점 시간이 지나 좌석이 해제되었습니다.'})
    }, [now])

    async function toggle(seat) {
        if (seat.status !== 'AVAILABLE') return
        setMessage(null)
        if (selected.includes(seat.id)) {
            try {
                await releaseSeat(eventId, seat.id, userId);
            } catch (e) {

            }
            setSelected((prev) => prev.filter((id) => id !== seat.id));
            return;
        }
        if (selected.length >= MAX_SELECT) {
            setMessage({type: 'error', text: `최대 ${MAX_SELECT}석까지 선택할 수 있습니다.`})
            return
        }
        try {
            const { expiresIn } = await holdSeat(eventId, seat.id, userId);
            setExpiresAt((prev) => ({ ...prev, [seat.id]: Date.now() + expiresIn * 1000 }))
            setSelected((prev) => [...prev, seat.id]);
        } catch (e) {
            if (e.code === 'SEAT_UNAVAILABLE') {
                setMessage({type: 'error', text: '다른 사용자가 이미 선택 중인 좌석이에요.'})
            } else {
                setMessage({type: 'error', text: e.message})
            }
        }
    }
    function changeSeat(seatId) {
        const seat = seats.find((s) => s.id === seatId)   // 좌석 하나 찾기
        return seat ? `${seat.row}${seat.number}` : ''    // 'A3'
    }

    async function onReserve() {
        setLoading(true);
        try {
            await reserve(eventId, userId, selected);
            setSelected([]);
            setSeats(await getSeats(eventId));
            setMine(await getMyReservations(userId));
            setMessage({type: 'success', text: '예약되었습니다.'});
        } catch (e) {
            if (e.code === 'SEAT_UNAVAILABLE') {
                setMessage({type: 'error', text: '다른 사용자가 이미 선택 중인 좌석이에요.'})
            } else {
                setMessage({type: 'error', text: e.message})
            }
        } finally {
            setLoading(false);
        }
    }

    const rows = {};
    for (const s of seats) {
        if (!rows[s.row]) {
            rows[s.row] = []
        }
        rows[s.row].push(s)
    }

    const rowList = Object.entries(rows);
    const selectedSeats = seats
        .filter((s) => selected.includes(s.id))
        .map((s) => {
            const remain = Math.max(0, Math.floor((expiresAt[s.id] - now) / 1000))
            const time = `${Math.floor(remain / 60)}:${String(remain % 60).padStart(2, '0')}`
            return {id: s.id, name: `${s.row}열 ${s.number}번`, time, urgent: remain <= 60}
        })

    // 예매 내역 API는 모든 콘서트 것을 주므로, 현재 콘서트 것만 남긴다
    const myReservations = mine.filter((r) => String(r.eventId) === eventId)

    function onCancel(id){
        cancelReservation(id, userId).then(() => {
            setMine((prev) => prev.filter((s) => (s.id) !== id))
            return getSeats(eventId).then(setSeats)
        });
    }

    return (
        <div className="page">
            <Link className="back" to="/">목록으로</Link>
            <header className="event-header">
                <div>
                    <span className="badge">콘서트</span>
                    <h1>{event?.name}</h1>
                </div>
                <label className="user">
                    사용자 ID
                    <input value={userId} readOnly/>
                </label>
            </header>

            <div className="booking">
                <div className="card">
                    <h2>좌석 선택</h2>
                    <div className="stage">STAGE</div>
                    <div className="seat-map">
                        {rowList.map(([row, list]) =>
                            <div className="row" key={row}>
                                <span className="row-label">{row}</span>
                                {list.map((s) => {
                                        const state = s.status !== 'AVAILABLE' ? 'taken' : selected.includes(s.id) ? 'selected' : 'free'
                                        return (
                                            <button
                                                key={s.id}
                                                disabled={state === 'taken'}
                                                className={`seat ${state}`}
                                                title={`${s.row}${s.number}`}
                                                onClick={() => toggle(s)}>{s.number}</button>
                                        )
                                    }
                                )}
                            </div>
                        )}
                    </div>

                    <div className="legend">
                        <span><i className="seat free"/> 선택 가능</span>
                        <span><i className="seat selected"/> 선택됨</span>
                        <span><i className="seat taken"/> 예매 완료</span>
                    </div>
                </div>

                <aside className="side">
                    <div className="card">
                        <h2>선택한 좌석 <span className="count">{selected.length} / {MAX_SELECT}</span></h2>
                        {selectedSeats.length === 0 ? (
                            <p className="muted">좌석도에서 좌석을 선택해 주세요.</p>
                        ) : (
                            <ul className="picked">
                                {selectedSeats.map((s) => (
                                    <li key={s.id}>
                                        <span>{s.name}</span>
                                        <span className={s.urgent ? 'timer urgent' : 'timer'}>{s.time}</span>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {message && <div className={`message ${message.type}`}>{message.text}</div>}

                        <button
                            disabled={!selected.length || loading}
                            onClick={onReserve}
                            className="primary">{loading ? '처리 중...' : `예매하기 (${selected.length})`}
                        </button>
                    </div>

                    <section className="card">
                        <h2>이 공연 예매 내역</h2>
                        {myReservations.length === 0 ? (
                            <p className="muted">예매 내역이 없습니다.</p>
                        ) : (
                            <ul className="mine">
                                {myReservations.map((r) => (
                                    <li key={r.id}>
                                        <span>{changeSeat(r.seatId)}</span>
                                        <button className="ghost" onClick={() => onCancel(r.id)}>취소</button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    )
}
