import { useState } from 'react';

const HUBS = [
  { id: 'hub-gbd', name: '강남 테헤란로', lat: 37.5007, lng: 127.0368, radiusKm: 1.5 },
  { id: 'hub-cbd', name: '광화문 종로', lat: 37.572, lng: 126.9785, radiusKm: 2.0 },
  { id: 'hub-ybd', name: '여의도 영등포', lat: 37.5263, lng: 126.9244, radiusKm: 1.5 },
  { id: 'hub-seocho', name: '서초 교대', lat: 37.4836, lng: 127.0325, radiusKm: 1.5 },
  { id: 'hub-gdi', name: '구로 가산디지털단지', lat: 37.4831, lng: 126.892, radiusKm: 1.5 },
];

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getHubPreview(location) {
  if (!location) return null;
  let nearest = null;
  let minDist = Infinity;
  for (const hub of HUBS) {
    const dist = haversineKm(location.lat, location.lng, hub.lat, hub.lng);
    if (dist <= hub.radiusKm && dist < minDist) {
      minDist = dist;
      nearest = hub;
    }
  }
  return nearest;
}

export default function EnterScreen({ onEnter }) {
  const [gender, setGender] = useState(null);
  const [nickname, setNickname] = useState('');
  const [location, setLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const handleGetLocation = () => {
    setLocating(true);
    setError('');
    if (!navigator.geolocation) {
      setLocation({ lat: 37.5665, lng: 126.978 });
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocation({ lat: 37.5665, lng: 126.978 });
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const handleEnter = () => {
    if (!gender) {
      setError('성별을 선택해주세요');
      return;
    }
    if (!nickname.trim()) {
      setError('닉네임을 입력해주세요');
      return;
    }
    onEnter({
      gender,
      nickname: nickname.trim(),
      location,
    });
  };

  return (
    <div style={s.bg}>
      <div style={s.card}>
        <h1 style={s.logo}>TalkTime</h1>
        <p style={s.sub}>GPS 기반 실시간 대화 공간</p>

        <div style={s.group}>
          <span style={s.label}>성별</span>
          <div style={s.row}>
            <button
              style={{ ...s.gBtn, ...(gender === 'male' ? s.gMale : {}) }}
              onClick={() => setGender('male')}
            >
              남자
            </button>
            <button
              style={{ ...s.gBtn, ...(gender === 'female' ? s.gFemale : {}) }}
              onClick={() => setGender('female')}
            >
              여자
            </button>
          </div>
        </div>

        <div style={s.group}>
          <span style={s.label}>
            닉네임 <span style={s.badge}>공개</span>
          </span>
          <div style={s.inputWrap}>
            <input
              style={s.input}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEnter();
              }}
              placeholder="다른 사람에게 보일 이름"
              maxLength={16}
              autoComplete="off"
            />
          </div>
        </div>

        <div style={s.group}>
          <span style={s.label}>위치 (GPS 기반 허브 배정)</span>
          <button
            style={{ ...s.locBtn, ...(location ? s.locActive : {}) }}
            onClick={handleGetLocation}
            disabled={locating}
          >
            {locating ? '현재 위치 가져오는 중...' : location ? '현재 위치 설정됨' : '내 위치 사용하기'}
          </button>
          {location &&
            (() => {
              const hub = getHubPreview(location);
              return hub ? (
                <div style={s.hubBadge}>
                  <span style={s.hubDot} />
                  <span style={s.hubLabel}>{hub.name} 허브</span>
                  <span style={s.hubSub}>로 입장합니다</span>
                </div>
              ) : (
                <p style={s.hubNone}>허브 범위 밖이면 서울 공용 공간으로 배정됩니다.</p>
              );
            })()}
        </div>

        {error && <p style={s.err}>{error}</p>}

        <button style={s.enterBtn} onClick={handleEnter}>
          입장하기
        </button>

        <p style={s.hint}>위치 권한이 없으면 서울 기본 위치로 처리됩니다.</p>
      </div>
    </div>
  );
}

const s = {
  bg: {
    width: '100vw',
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0d1117 0%, #161b27 50%, #0d1117 100%)',
    overflowY: 'auto',
  },
  card: {
    background: 'rgba(255,255,255,0.04)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 24,
    padding: '44px 40px',
    width: 420,
    maxWidth: '92vw',
    margin: '20px 0',
  },
  logo: {
    fontSize: 42,
    fontWeight: 800,
    textAlign: 'center',
    marginBottom: 8,
    background: 'linear-gradient(135deg, #a78bfa, #22d3ee)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  sub: { textAlign: 'center', color: '#64748b', fontSize: 13, marginBottom: 32 },
  group: { marginBottom: 20 },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    fontWeight: 500,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
  },
  badge: {
    fontSize: 10,
    padding: '1px 7px',
    borderRadius: 10,
    background: 'rgba(6,182,212,0.15)',
    color: '#22d3ee',
    border: '1px solid rgba(6,182,212,0.3)',
    textTransform: 'none',
    letterSpacing: 0,
  },
  row: { display: 'flex', gap: 10 },
  gBtn: {
    flex: 1,
    padding: '12px',
    borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.1)',
    background: 'rgba(255,255,255,0.04)',
    color: '#64748b',
    fontSize: 15,
    transition: 'all 0.15s',
  },
  gMale: { border: '1px solid #3b82f6', background: 'rgba(59,130,246,0.15)', color: '#60a5fa' },
  gFemale: { border: '1px solid #ec4899', background: 'rgba(236,72,153,0.15)', color: '#f472b6' },
  inputWrap: {
    display: 'flex',
    alignItems: 'center',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#e2e8f0',
    fontSize: 15,
    padding: '13px 14px',
  },
  locBtn: {
    width: '100%',
    padding: '12px',
    borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.1)',
    background: 'rgba(255,255,255,0.04)',
    color: '#64748b',
    fontSize: 14,
    transition: 'all 0.15s',
  },
  locActive: { border: '1px solid #10b981', background: 'rgba(16,185,129,0.1)', color: '#34d399' },
  hubBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    padding: '8px 12px',
    borderRadius: 10,
    background: 'rgba(16,185,129,0.08)',
    border: '1px solid rgba(16,185,129,0.25)',
  },
  hubDot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    background: '#10b981',
    flexShrink: 0,
    boxShadow: '0 0 6px #10b981',
  },
  hubLabel: { color: '#34d399', fontSize: 13, fontWeight: 600 },
  hubSub: { color: '#475569', fontSize: 12 },
  hubNone: { fontSize: 11, color: '#475569', marginTop: 6, textAlign: 'center' },
  err: { color: '#f87171', fontSize: 13, marginBottom: 12, textAlign: 'center' },
  enterBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: 12,
    border: 'none',
    background: 'linear-gradient(135deg, #7c3aed, #0891b2)',
    color: '#fff',
    fontSize: 16,
    fontWeight: 600,
    marginBottom: 12,
  },
  hint: { fontSize: 11, color: '#334155', textAlign: 'center' },
};
