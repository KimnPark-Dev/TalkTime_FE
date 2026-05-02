import { useState, useEffect } from 'react';

const DURATION = 30;
const R = 46;
const CIRC = 2 * Math.PI * R;

export default function ConversationTimer({ conversation }) {
  const [timeLeft, setTimeLeft] = useState(DURATION);

  useEffect(() => {
    const tick = () => {
      const elapsed = (Date.now() - conversation.clientStartTime) / 1000;
      setTimeLeft(Math.max(0, DURATION - elapsed));
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [conversation.clientStartTime]);

  const frac   = timeLeft / DURATION;
  const offset = CIRC * (1 - frac);
  const color  = timeLeft > 10 ? '#22d3ee' : '#f87171';

  return (
    <div style={s.card}>
      <p style={s.partner}>{conversation.partnerName}님과 대화 중</p>

      <svg width={R * 2 + 12} height={R * 2 + 12} style={{ overflow: 'visible', margin: '8px 0' }}>
        {/* 배경 트랙 */}
        <circle
          cx={R + 6} cy={R + 6} r={R}
          fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5"
        />
        {/* 진행 링 */}
        <circle
          cx={R + 6} cy={R + 6} r={R}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${R + 6} ${R + 6})`}
          style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.3s' }}
        />
        {/* 숫자 */}
        <text
          x={R + 6} y={R + 6}
          textAnchor="middle" dominantBaseline="central"
          fill={color}
          fontSize="30" fontWeight="700"
          fontFamily="Segoe UI, sans-serif"
        >
          {Math.ceil(timeLeft)}
        </text>
      </svg>

      <p style={s.label}>스몰토크 진행 중…</p>
    </div>
  );
}

const s = {
  card: {
    background: 'rgba(13,17,23,0.9)', backdropFilter: 'blur(12px)',
    border: '1px solid rgba(34,211,238,0.2)', borderRadius: 20,
    padding: '24px 36px', textAlign: 'center',
    pointerEvents: 'auto',
  },
  partner: { fontSize: 16, fontWeight: 600, color: '#e2e8f0', marginBottom: 4 },
  label:   { fontSize: 12, color: '#64748b', marginTop: 4 },
};
