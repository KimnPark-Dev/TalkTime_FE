import { useState, useEffect, useRef } from 'react';

const DURATION = 30;
const R = 28;
const CIRC = 2 * Math.PI * R;

// ── 커피 잔 SVG ──────────────────────────────────────────────
function CoffeeAnim({ frac }) {
  const maxH   = 44;
  const topY   = 20;
  const liquidH = Math.max(0, frac * maxH);
  const liquidY = topY + (1 - frac) * maxH;
  const steamA  = Math.min(frac * 0.7, 0.55);

  return (
    <svg width="64" height="76" viewBox="0 0 70 82">
      {/* 스팀 */}
      {frac > 0.2 && (
        <>
          <path d="M22 15 Q17 9 22 3" fill="none"
            stroke={`rgba(180,180,180,${steamA})`} strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M35 13 Q30 7 35 1" fill="none"
            stroke={`rgba(180,180,180,${steamA * 0.85})`} strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M48 15 Q43 9 48 3" fill="none"
            stroke={`rgba(180,180,180,${steamA * 0.9})`} strokeWidth="1.5" strokeLinecap="round"/>
        </>
      )}
      {/* 컵 몸체 */}
      <path d="M8 18 L14 64 L56 64 L62 18 Z"
        fill="#12080200" stroke="#92400e" strokeWidth="1.5"/>
      {/* 액체 클립 */}
      <defs>
        <clipPath id="coffeeClip">
          <path d="M9 19 L14.5 63 L55.5 63 L61 19 Z"/>
        </clipPath>
      </defs>
      {/* 컵 배경 (어두운 내부) */}
      <path d="M9 19 L14.5 63 L55.5 63 L61 19 Z" fill="#1a0800"/>
      {/* 액체 */}
      {liquidH > 0 && (
        <rect x="0" y={liquidY} width="70" height={liquidH + 2}
          fill="#7c2d12" clipPath="url(#coffeeClip)"/>
      )}
      {/* 크림 라인 */}
      {liquidH > 3 && (
        <rect x="0" y={liquidY} width="70" height="3"
          fill="#c8956c" clipPath="url(#coffeeClip)" opacity="0.75"/>
      )}
      {/* 손잡이 */}
      <path d="M62 28 Q74 28 74 38 Q74 48 62 48"
        fill="none" stroke="#92400e" strokeWidth="2"/>
      {/* 받침대 */}
      <ellipse cx="35" cy="67" rx="28" ry="5"
        fill="none" stroke="#92400e" strokeWidth="1.5"/>
    </svg>
  );
}

// ── 담배 SVG ─────────────────────────────────────────────────
function CigaretteAnim({ frac }) {
  const filterW   = 14;
  const bodyTotal = 58;
  const burnedW   = (1 - frac) * bodyTotal;
  const unburnedW = frac * bodyTotal;
  const emberX    = 4 + burnedW;
  const smokeA    = frac < 0.95 ? 0.5 : 0;

  return (
    <svg width="80" height="52" viewBox="0 0 80 52">
      {/* 연기 */}
      <path
        d={`M ${emberX} 16 Q ${emberX - 5} 10 ${emberX + 2} 3`}
        fill="none"
        stroke={`rgba(160,160,160,${smokeA})`}
        strokeWidth="1.5" strokeLinecap="round"
      />
      {/* 재 */}
      {burnedW > 0 && (
        <rect x="4" y="21" width={burnedW} height="10" rx="2" fill="#6b7280"/>
      )}
      {/* 담배 몸체 */}
      {unburnedW > 0 && (
        <rect x={4 + burnedW} y="21" width={unburnedW} height="10" rx="2" fill="#f0e8d8"/>
      )}
      {/* 필터 */}
      <rect x={4 + bodyTotal} y="21" width={filterW} height="10" rx="2" fill="#b45309"/>
      {/* 불씨 */}
      {frac < 0.99 && (
        <>
          <ellipse cx={emberX} cy="26" rx="4.5" ry="6" fill="#f97316" opacity="0.9"/>
          <ellipse cx={emberX} cy="26" rx="2" ry="3.5" fill="#fef08a" opacity="0.9"/>
        </>
      )}
    </svg>
  );
}

// ── 메인 컴포넌트 ─────────────────────────────────────────────
export default function PrivateChat({ conversation, myId, socket }) {
  const [messages, setMessages] = useState([]);
  const [input,    setInput]    = useState('');
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const bottomRef = useRef(null);

  const convType = conversation.convType || 'coffee';

  // 타이머
  useEffect(() => {
    const tick = () => {
      const elapsed = (Date.now() - conversation.clientStartTime) / 1000;
      setTimeLeft(Math.max(0, DURATION - elapsed));
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [conversation.clientStartTime]);

  // 1:1 메시지 수신
  useEffect(() => {
    const handler = msg => {
      setMessages(prev => [...prev, msg]);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    };
    socket.on('private_message', handler);
    return () => socket.off('private_message', handler);
  }, [socket]);

  const send = () => {
    const msg = input.trim();
    if (!msg) return;
    socket.emit('private_message', {
      recipientId: conversation.partnerId,
      message: msg,
    });
    setInput('');
  };

  const frac   = timeLeft / DURATION;
  const offset = CIRC * (1 - frac);
  const tColor = timeLeft > 10 ? '#22d3ee' : '#f87171';

  return (
    <div style={s.overlay}>
      <div style={s.panel}>

        {/* ── 헤더: [애니메이션] [상대 정보] [타이머] ── */}
        <div style={s.header}>
          {/* 커피/담배 애니메이션 */}
          <div style={s.animWrap}>
            {convType === 'cigarette'
              ? <CigaretteAnim frac={frac} />
              : <CoffeeAnim    frac={frac} />
            }
          </div>

          {/* 상대 정보 */}
          <div style={s.partnerBlock}>
            <span style={s.partnerName}>{conversation.partnerName}</span>
            <span style={s.typeLabel}>
              {convType === 'cigarette' ? '🚬 담배 타임' : '☕ 커피 타임'}
            </span>
          </div>

          {/* 원형 타이머 */}
          <svg width={R * 2 + 8} height={R * 2 + 8} style={{ flexShrink: 0 }}>
            <circle cx={R + 4} cy={R + 4} r={R}
              fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="3.5"/>
            <circle cx={R + 4} cy={R + 4} r={R}
              fill="none" stroke={tColor} strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${R + 4} ${R + 4})`}
              style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.3s' }}
            />
            <text x={R + 4} y={R + 4}
              textAnchor="middle" dominantBaseline="central"
              fill={tColor} fontSize="17" fontWeight="700"
              fontFamily="Segoe UI, sans-serif">
              {Math.ceil(timeLeft)}
            </text>
          </svg>
        </div>

        {/* ── 메시지 영역 ── */}
        <div style={s.msgs}>
          {messages.length === 0 && (
            <div style={s.emptyWrap}>
              <p style={s.emptyText}>
                {DURATION}초 동안 자유롭게 대화해보세요!
              </p>
            </div>
          )}
          {messages.map(msg => {
            const isMine = msg.senderId === myId;
            return (
              <div
                key={msg.id}
                style={{ ...s.row, justifyContent: isMine ? 'flex-end' : 'flex-start' }}
              >
                <div style={{ ...s.bubble, ...(isMine ? s.mine : s.theirs) }}>
                  {msg.message}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* ── 입력 ── */}
        <div style={s.inputRow}>
          <input
            style={s.input}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="메시지 입력…"
            onKeyDown={e => {
              e.stopPropagation();
              if (e.key === 'Enter') { send(); e.preventDefault(); }
            }}
            autoFocus
            maxLength={200}
          />
          <button style={s.sendBtn} onClick={send}>전송</button>
        </div>

      </div>
    </div>
  );
}

const s = {
  overlay: {
    position: 'absolute', inset: 0, zIndex: 35,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
  },
  panel: {
    width: 400, height: 540,
    background: '#0d1117',
    border: '1px solid rgba(34,211,238,0.2)',
    borderRadius: 20,
    display: 'flex', flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 0 50px rgba(34,211,238,0.07)',
  },
  header: {
    display: 'flex', alignItems: 'center',
    padding: '12px 16px', gap: 12,
    borderBottom: '1px solid rgba(255,255,255,0.07)',
    flexShrink: 0,
  },
  animWrap:    { flexShrink: 0, display: 'flex', alignItems: 'center' },
  partnerBlock: {
    flex: 1, display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0,
  },
  partnerName: {
    fontSize: 15, fontWeight: 700, color: '#e2e8f0',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  typeLabel:    { fontSize: 11, color: '#475569', marginTop: 1 },
  msgs: {
    flex: 1, overflowY: 'auto',
    padding: '12px 14px 6px',
    display: 'flex', flexDirection: 'column', gap: 8,
  },
  emptyWrap: {
    flex: 1, display: 'flex', alignItems: 'center',
    justifyContent: 'center', paddingTop: 60,
  },
  emptyText:  { fontSize: 13, color: '#475569', textAlign: 'center' },
  row:        { display: 'flex' },
  bubble: {
    maxWidth: '72%', padding: '9px 13px', borderRadius: 14,
    fontSize: 14, lineHeight: 1.45, wordBreak: 'break-word',
  },
  mine:   {
    background: 'linear-gradient(135deg, #7c3aed, #0891b2)',
    color: '#fff', borderBottomRightRadius: 4,
  },
  theirs: {
    background: 'rgba(255,255,255,0.08)',
    color: '#cbd5e1', borderBottomLeftRadius: 4,
  },
  inputRow: {
    display: 'flex', flexShrink: 0,
    borderTop: '1px solid rgba(255,255,255,0.07)',
  },
  input: {
    flex: 1, background: 'transparent', border: 'none', outline: 'none',
    color: '#e2e8f0', fontSize: 14, padding: '12px 14px',
  },
  sendBtn: {
    padding: '0 16px', background: 'transparent', border: 'none',
    borderLeft: '1px solid rgba(255,255,255,0.07)',
    color: '#7c3aed', fontSize: 14, fontWeight: 600,
  },
};
