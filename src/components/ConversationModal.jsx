export default function ConversationModal({ request, onAccept, onReject }) {
  const isCoffe = request.convType === 'coffee';
  const emoji   = isCoffe ? '☕' : '🚬';
  const label   = isCoffe ? '커피' : '담배';

  return (
    <div style={s.overlay}>
      <div style={s.card}>
        <div style={s.icon}>{emoji}</div>
        <h3 style={s.name}>{request.initiatorName}</h3>
        <p style={s.desc}>님이 {label} 대화를 신청했어요</p>
        <p style={s.hint}>수락하면 30초 스몰토크가 시작됩니다</p>
        <div style={s.row}>
          <button style={s.accept} onClick={onAccept}>수락</button>
          <button style={s.reject} onClick={onReject}>거절</button>
        </div>
      </div>
    </div>
  );
}

const s = {
  overlay: {
    position: 'absolute', inset: 0, zIndex: 40,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
  },
  card: {
    background: '#131320', border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 22, padding: '36px 40px', textAlign: 'center', minWidth: 280,
    animation: 'fadeIn 0.2s ease',
  },
  icon:  { fontSize: 44, marginBottom: 12 },
  name:  { fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 },
  desc:  { fontSize: 15, color: '#94a3b8', marginBottom: 8 },
  hint:  { fontSize: 12, color: '#475569', marginBottom: 24 },
  row:   { display: 'flex', gap: 12 },
  accept: {
    flex: 1, padding: '13px', borderRadius: 12, border: 'none',
    background: 'linear-gradient(135deg, #059669, #0891b2)',
    color: '#fff', fontSize: 15, fontWeight: 600,
  },
  reject: {
    flex: 1, padding: '13px', borderRadius: 12,
    border: '1px solid rgba(255,255,255,0.12)',
    background: 'rgba(255,255,255,0.04)',
    color: '#94a3b8', fontSize: 15,
  },
};
