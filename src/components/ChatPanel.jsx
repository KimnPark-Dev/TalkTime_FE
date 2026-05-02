import { useState, useRef, useEffect } from 'react';

export default function ChatPanel({ messages, onSend, open, onToggle }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const send = () => {
    const msg = input.trim();
    if (!msg) return;
    onSend(msg);
    setInput('');
  };

  return (
    <div style={{ ...s.panel, height: open ? 280 : 42 }}>
      {/* 헤더 */}
      <div style={s.header} onClick={onToggle}>
        <span>💬 채팅</span>
        <span style={{ fontSize: 10, color: '#475569' }}>{open ? '▼' : '▲'}</span>
      </div>

      {open && (
        <>
          {/* 메시지 목록 */}
          <div style={s.msgs}>
            {messages.length === 0 && (
              <p style={s.empty}>아직 메시지가 없습니다</p>
            )}
            {messages.map(msg => (
              <div
                key={msg.id}
                style={{ ...s.msg, ...(msg.isSystem ? s.sysMsg : {}) }}
              >
                {!msg.isSystem && (
                  <span style={s.sender}>{msg.displayName}&nbsp;</span>
                )}
                <span style={s.text}>{msg.message}</span>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* 입력 */}
          <div style={s.inputRow}>
            <input
              style={s.input}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="메시지 입력… (Enter 전송)"
              onKeyDown={e => {
                e.stopPropagation(); // 이동키 막기
                if (e.key === 'Enter') { send(); e.preventDefault(); }
              }}
              maxLength={200}
            />
            <button style={s.sendBtn} onClick={send}>전송</button>
          </div>
        </>
      )}
    </div>
  );
}

const s = {
  panel: {
    position: 'absolute', bottom: 0, right: 0,
    width: 320, background: 'rgba(13,17,23,0.88)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderBottom: 'none', borderRight: 'none',
    borderTopLeftRadius: 14,
    transition: 'height 0.2s ease',
    overflow: 'hidden', zIndex: 10,
    display: 'flex', flexDirection: 'column',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '10px 14px', cursor: 'pointer', flexShrink: 0,
    color: '#94a3b8', fontSize: 13, fontWeight: 500,
    borderBottom: '1px solid rgba(255,255,255,0.06)',
    userSelect: 'none',
  },
  msgs: {
    flex: 1, overflowY: 'auto', padding: '8px 12px',
    display: 'flex', flexDirection: 'column', gap: 4,
  },
  empty: { fontSize: 12, color: '#334155', textAlign: 'center', marginTop: 16 },
  msg:   { fontSize: 13, lineHeight: 1.45, wordBreak: 'break-word' },
  sysMsg: { color: '#22d3ee', fontSize: 12, fontStyle: 'italic' },
  sender: { color: '#7c3aed', fontWeight: 600 },
  text:   { color: '#cbd5e1' },
  inputRow: {
    display: 'flex', borderTop: '1px solid rgba(255,255,255,0.06)', flexShrink: 0,
  },
  input: {
    flex: 1, background: 'transparent', border: 'none', outline: 'none',
    color: '#e2e8f0', fontSize: 13, padding: '10px 12px',
  },
  sendBtn: {
    padding: '0 14px', background: 'transparent',
    border: 'none', borderLeft: '1px solid rgba(255,255,255,0.06)',
    color: '#7c3aed', fontSize: 13, fontWeight: 600,
  },
};
