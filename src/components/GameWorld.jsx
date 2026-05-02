import { useEffect, useRef, useState, useCallback } from 'react';
import socket from '../socket';
import ChatPanel from './ChatPanel';
import ConversationModal from './ConversationModal';
import PrivateChat from './PrivateChat';

const WORLD_W = 2000;
const WORLD_H = 1600;
const PLAYER_R = 18;
const SPEED = 190;
const SEND_MS = 50;
const PROX_RANGE = 280;
const NEARBY_MS = 120;

const ZONES = [
  { x: 80, y: 80, w: 300, h: 220, fill: '#1e0f05', stroke: '#78350f', label: '☕ 카페 거리', tc: '#d97706' },
  { x: 780, y: 620, w: 440, h: 320, fill: '#051a05', stroke: '#166534', label: '🌳 공원', tc: '#4ade80' },
  { x: 700, y: 180, w: 600, h: 360, fill: '#0f1122', stroke: '#312e81', label: '🏛 광장', tc: '#818cf8' },
  { x: 1620, y: 80, w: 300, h: 220, fill: '#0f0f22', stroke: '#4c1d95', label: '🏙 번화가', tc: '#a78bfa' },
  { x: 80, y: 1300, w: 220, h: 220, fill: '#1a1205', stroke: '#78350f', label: '🏪 편의점', tc: '#fbbf24' },
];

function buildWorldCanvas() {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(0, 770, WORLD_W, 100);
  ctx.fillRect(960, 0, 100, WORLD_H);

  ctx.strokeStyle = 'rgba(255,255,180,0.06)';
  ctx.lineWidth = 2;
  ctx.setLineDash([28, 18]);
  ctx.beginPath();
  ctx.moveTo(0, 820);
  ctx.lineTo(WORLD_W, 820);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1010, 0);
  ctx.lineTo(1010, WORLD_H);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,255,255,0.022)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= WORLD_W; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD_H);
    ctx.stroke();
  }
  for (let y = 0; y <= WORLD_H; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_W, y);
    ctx.stroke();
  }

  ZONES.forEach((z) => {
    ctx.fillStyle = z.fill;
    rrPath(ctx, z.x, z.y, z.w, z.h, 14);
    ctx.fill();
    ctx.strokeStyle = z.stroke;
    ctx.lineWidth = 1.5;
    rrPath(ctx, z.x, z.y, z.w, z.h, 14);
    ctx.stroke();
    ctx.fillStyle = z.tc;
    ctx.font = 'bold 15px Segoe UI';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(z.label, z.x + z.w / 2, z.y + z.h / 2);
  });

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, WORLD_W - 4, WORLD_H - 4);

  return c;
}

function rrPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function ghostPath(ctx, x, y, unit) {
  const points = [
    [8, 0], [16, 0], [18, 1], [20, 3], [22, 5], [23, 7],
    [23, 16], [24, 18], [25, 21], [25, 23], [24, 24], [23, 24],
    [23, 25], [24, 26], [23, 27], [21, 27], [21, 29], [19, 31],
    [17, 32], [17, 35], [14, 35], [14, 32], [10, 32], [10, 35],
    [7, 35], [7, 32], [5, 31], [3, 29], [3, 27], [1, 27],
    [0, 26], [1, 25], [1, 24], [0, 24], [0, 21], [1, 18],
    [2, 16], [2, 7], [3, 5], [5, 3], [7, 1],
  ];

  ctx.beginPath();
  points.forEach(([px, py], index) => {
    const dx = x + px * unit;
    const dy = y + py * unit;
    if (index === 0) ctx.moveTo(dx, dy);
    else ctx.lineTo(dx, dy);
  });
  ctx.closePath();
}

function drawGhostSprite(ctx, p, isLocal) {
  const unit = 2;
  const width = 25 * unit;
  const height = 35 * unit;
  const moving = Boolean(p.isMoving);
  const phase = p.walkCycle || 0;
  const facing = p.direction === 'left' ? -1 : 1;
  const bob = moving ? Math.sin(phase) * 3.2 : 0;
  const sway = moving ? Math.sin(phase) * 2.2 : 0;
  const lean = moving ? Math.sin(phase) * 0.06 * facing : 0;
  const squash = moving ? 1 - Math.abs(Math.sin(phase)) * 0.05 : 1;
  const stretch = moving ? 1 + Math.abs(Math.sin(phase)) * 0.04 : 1;
  const left = Math.round(-width / 2);
  const top = Math.round(-height / 2);
  const footLift = moving ? Math.max(0, Math.sin(phase)) * 3.6 : 0;
  const otherFootLift = moving ? Math.max(0, Math.sin(phase + Math.PI)) * 3.6 : 0;
  const stepSpread = moving ? Math.sin(phase) * 1.6 : 0;

  ctx.save();
  ctx.translate(Math.round(p.x + sway), Math.round(p.y + bob));
  ctx.transform(1, lean, 0, 1, 0, 0);
  ctx.scale(stretch * facing, squash);
  if (isLocal) {
    ctx.shadowColor = '#baf7e3';
    ctx.shadowBlur = 18;
  }

  const fill = ctx.createLinearGradient(left, top, left + width, top + height);
  fill.addColorStop(0, '#d8f7e8');
  fill.addColorStop(0.5, '#caefdc');
  fill.addColorStop(1, '#bbe7d1');

  ghostPath(ctx, left, top, unit);
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.shadowBlur = 0;
  ghostPath(ctx, left, top, unit);
  ctx.strokeStyle = '#261325';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'miter';
  ctx.stroke();

  ctx.fillStyle = 'rgba(20, 12, 20, 0.18)';
  ctx.beginPath();
  ctx.ellipse(-8 - stepSpread, top + height + 3 - footLift * 0.18, 5.5, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(8 + stepSpread, top + height + 3 - otherFootLift * 0.18, 5.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#050505';
  ctx.fillRect(left + 7 * unit - stepSpread * 0.35, top + 11 * unit + footLift * 0.35, 3 * unit, 4 * unit);
  ctx.fillRect(left + 15 * unit + stepSpread * 0.35, top + 11 * unit + otherFootLift * 0.35, 3 * unit, 4 * unit);

  ctx.restore();

  return { width, height };
}

function drawPlayer(ctx, p, isLocal) {
  const sprite = drawGhostSprite(ctx, p, isLocal);

  const name = p.displayName.length > 13 ? p.displayName.slice(0, 13) + '…' : p.displayName;
  ctx.font = `${isLocal ? '600 ' : ''}11px Segoe UI`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bw = ctx.measureText(name).width + 14;
  const bh = 18;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rrPath(ctx, p.x - bw / 2, p.y + sprite.height / 2 + 4, bw, bh, 4);
  ctx.fill();
  ctx.fillStyle = isLocal ? '#fff' : '#cbd5e1';
  ctx.fillText(name, p.x, p.y + sprite.height / 2 + 13);
}

function drawProximity(ctx, me, others) {
  others.forEach((p) => {
    const dist = Math.hypot(p.x - me.x, p.y - me.y);
    if (dist >= PROX_RANGE) return;
    const a = (1 - dist / PROX_RANGE) * 0.7;

    ctx.strokeStyle = `rgba(6,182,212,${a * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(me.x, me.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = `rgba(6,182,212,${a})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(6,182,212,${a * 0.9})`;
    ctx.font = 'bold 11px Segoe UI';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('클릭', p.x, p.y - PLAYER_R - 22);
  });
}

function drawDirectionArrow(ctx, W, H, me, others) {
  if (others.length === 0) return;

  let nearest = null;
  let nearestDist = Infinity;
  others.forEach((p) => {
    const d = Math.hypot(p.x - me.x, p.y - me.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = p;
    }
  });
  if (!nearest || nearestDist < PROX_RANGE) return;

  const angle = Math.atan2(nearest.y - me.y, nearest.x - me.x);
  const margin = 60;
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.min(cx, cy) - margin;
  const ax = cx + Math.cos(angle) * r;
  const ay = cy + Math.sin(angle) * r;

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);

  ctx.fillStyle = 'rgba(6,182,212,0.75)';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fill();

  ctx.rotate(-angle);
  ctx.fillStyle = '#22d3ee';
  ctx.font = '10px Segoe UI';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${nearest.displayName} →`, 0, -22);

  ctx.restore();
}

function drawHUD(ctx, W, H, state, profile, hubName) {
  const count = Object.keys(state.players).length + (state.localPlayer ? 1 : 0);

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rrPath(ctx, 12, 12, 130, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px Segoe UI';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`👥 ${count}명 접속 중`, 22, 26);

  if (hubName) {
    const label = `📍 ${hubName} 허브`;
    ctx.font = 'bold 11px Segoe UI';
    const bw = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(16,185,129,0.15)';
    rrPath(ctx, 12, 46, bw, 24, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,185,129,0.4)';
    ctx.lineWidth = 1;
    rrPath(ctx, 12, 46, bw, 24, 6);
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 22, 58);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  rrPath(ctx, 12, H - 36, 250, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.font = '10px Segoe UI';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / 방향키: 이동   근처 플레이어 클릭: 대화 신청', 20, H - 24);
}

export default function GameWorld({ profile }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    myId: null,
    localPlayer: null,
    players: {},
    keys: {},
    camera: { x: 0, y: 0 },
    lastSendMs: 0,
    lastNearbyMs: 0,
    worldCanvas: null,
  });

  const [chatMessages, setChatMessages] = useState([]);
  const [chatOpen, setChatOpen] = useState(true);
  const [nearbyPlayers, setNearbyPlayers] = useState([]);
  const [hubName, setHubName] = useState('');
  const hubNameRef = useRef('');

  const [convRequest, setConvRequest] = useState(null);
  const [convActive, setConvActive] = useState(null);
  const [convChoice, setConvChoice] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const state = stateRef.current;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    state.worldCanvas = buildWorldCanvas();

    const onKeyDown = (e) => {
      state.keys[e.key] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    };
    const onKeyUp = (e) => {
      state.keys[e.key] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onClick = (e) => {
      if (!state.localPlayer) return;
      const rect = canvas.getBoundingClientRect();
      const wx = e.clientX - rect.left + state.camera.x;
      const wy = e.clientY - rect.top + state.camera.y;

      Object.values(state.players).forEach((p) => {
        if (p.userId === state.myId) return;
        const clickDist = Math.hypot(p.x - wx, p.y - wy);
        const proxDist = Math.hypot(p.x - state.localPlayer.x, p.y - state.localPlayer.y);
        if (clickDist < PLAYER_R + 14 && proxDist < PROX_RANGE) {
          setConvChoice({ playerId: p.userId, name: p.displayName });
        }
      });
    };
    canvas.addEventListener('click', onClick);

    socket.connect();

    socket.on('room_snapshot', (data) => {
      state.myId = data.myUserId;
      data.players.forEach((p) => {
        if (p.userId === data.myUserId) state.localPlayer = { ...p };
        else state.players[p.userId] = { ...p, targetX: p.x, targetY: p.y };
      });
      setChatMessages(data.chatBuffer || []);
      if (data.hubName) {
        setHubName(data.hubName);
        hubNameRef.current = data.hubName;
      }
    });

    socket.on('user_joined', ({ player }) => {
      if (player.userId !== state.myId) {
        state.players[player.userId] = { ...player, targetX: player.x, targetY: player.y };
      }
    });

    socket.on('user_left', ({ userId }) => {
      delete state.players[userId];
    });

    socket.on('user_moved', ({ userId, x, y, direction }) => {
      const p = state.players[userId];
      if (p) {
        p.targetX = x;
        p.targetY = y;
        p.direction = direction;
      }
    });

    socket.on('state_correction', ({ x, y }) => {
      if (state.localPlayer) {
        state.localPlayer.x = x;
        state.localPlayer.y = y;
      }
    });

    socket.on('chat_message', (msg) => {
      setChatMessages((prev) => [...prev.slice(-99), msg]);
    });

    socket.on('conversation_incoming', (data) => {
      setConvRequest({ ...data, convType: data.type });
    });

    socket.on('conversation_started', (data) => {
      setConvRequest(null);
      setConvActive({ ...data, clientStartTime: Date.now() });
    });

    socket.on('conversation_rejected', ({ targetName }) => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          userId: 'system',
          displayName: '알림',
          message: `${targetName}님이 대화를 거절했습니다.`,
          isSystem: true,
          timestamp: Date.now(),
        },
      ]);
    });

    socket.on('conversation_ended', ({ conversationId }) => {
      setConvActive((prev) => (prev?.conversationId === conversationId ? null : prev));
    });

    socket.emit('join_room', {
      profile: { gender: profile.gender, nickname: profile.nickname },
      gpsLocation: profile.location,
    });

    let raf;
    let lastTs = 0;

    const loop = (ts) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      const { localPlayer, players, keys, camera } = state;

      if (localPlayer) {
        let dx = 0;
        let dy = 0;
        if (keys.ArrowUp || keys.w || keys.W) dy -= 1;
        if (keys.ArrowDown || keys.s || keys.S) dy += 1;
        if (keys.ArrowLeft || keys.a || keys.A) dx -= 1;
        if (keys.ArrowRight || keys.d || keys.D) dx += 1;

        if (dx || dy) {
          const len = Math.hypot(dx, dy);
          const step = SPEED * dt;
          localPlayer.x = Math.max(PLAYER_R, Math.min(WORLD_W - PLAYER_R, localPlayer.x + (dx / len) * step));
          localPlayer.y = Math.max(PLAYER_R, Math.min(WORLD_H - PLAYER_R, localPlayer.y + (dy / len) * step));
          if (Math.abs(dx) >= Math.abs(dy)) localPlayer.direction = dx > 0 ? 'right' : 'left';
          else localPlayer.direction = dy > 0 ? 'down' : 'up';

          if (ts - state.lastSendMs > SEND_MS) {
            socket.emit('move', { x: localPlayer.x, y: localPlayer.y, direction: localPlayer.direction });
            state.lastSendMs = ts;
          }
        }

        localPlayer.isMoving = Boolean(dx || dy);
        localPlayer.walkCycle = (localPlayer.walkCycle || 0) + (localPlayer.isMoving ? dt * 10 : dt * 2);

        const tCx = localPlayer.x - canvas.width / 2;
        const tCy = localPlayer.y - canvas.height / 2;
        camera.x += (tCx - camera.x) * 0.12;
        camera.y += (tCy - camera.y) * 0.12;
        camera.x = Math.max(0, Math.min(WORLD_W - canvas.width, camera.x));
        camera.y = Math.max(0, Math.min(WORLD_H - canvas.height, camera.y));

        if (ts - state.lastNearbyMs > NEARBY_MS) {
          state.lastNearbyMs = ts;
          const nearby = Object.values(players).filter(
            (p) => Math.hypot(p.x - localPlayer.x, p.y - localPlayer.y) < PROX_RANGE
          );
          setNearbyPlayers(nearby);
        }
      }

      Object.values(players).forEach((p) => {
        if (p.targetX !== undefined) {
          const remaining = Math.hypot(p.targetX - p.x, p.targetY - p.y);
          p.isMoving = remaining > 0.6;
          p.walkCycle = (p.walkCycle || 0) + (p.isMoving ? dt * 9 : dt * 2);
          p.x += (p.targetX - p.x) * 0.18;
          p.y += (p.targetY - p.y) * 0.18;
        }
      });

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

      if (state.worldCanvas) ctx.drawImage(state.worldCanvas, 0, 0);

      if (localPlayer) drawProximity(ctx, localPlayer, Object.values(players));
      Object.values(players).forEach((p) => drawPlayer(ctx, p, false));
      if (localPlayer) drawPlayer(ctx, localPlayer, true);

      ctx.restore();

      if (localPlayer) drawDirectionArrow(ctx, canvas.width, canvas.height, localPlayer, Object.values(players));
      drawHUD(ctx, canvas.width, canvas.height, state, profile, hubNameRef.current);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('click', onClick);
      ['room_snapshot', 'user_joined', 'user_left', 'user_moved', 'state_correction',
        'chat_message', 'conversation_incoming', 'conversation_started',
        'conversation_rejected', 'conversation_ended'].forEach((ev) => socket.off(ev));
      socket.disconnect();
    };
  }, []); // eslint-disable-line

  const handleChat = useCallback((msg) => socket.emit('chat', { message: msg }), []);

  const handleConvRequest = useCallback((type) => {
    if (!convChoice) return;
    socket.emit('conversation_request', { targetUserId: convChoice.playerId, type });
    setConvChoice(null);
  }, [convChoice]);

  const handleConvResponse = useCallback((accepted) => {
    if (!convRequest) return;
    socket.emit('conversation_response', {
      conversationId: convRequest.conversationId,
      initiatorId: convRequest.initiatorId,
      accepted,
    });
    setConvRequest(null);
  }, [convRequest]);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />

      {nearbyPlayers.length > 0 && !convActive && !convRequest && (
        <div style={s.nearbyBar}>
          <span style={s.nearbyLabel}>근처에 있어요</span>
          {nearbyPlayers.map((p) => (
            <button
              key={p.userId}
              style={s.nearbyBtn}
              onClick={() => setConvChoice({ playerId: p.userId, name: p.displayName })}
            >
              {p.displayName}
            </button>
          ))}
        </div>
      )}

      {convChoice && (
        <div style={s.overlay} onClick={() => setConvChoice(null)}>
          <div style={s.choiceCard} onClick={(e) => e.stopPropagation()}>
            <p style={s.choiceTo}>
              <span style={{ color: '#22d3ee' }}>@{convChoice.name}</span>
              <span style={{ color: '#64748b', fontSize: 13, marginLeft: 6 }}>에게 대화 신청</span>
            </p>
            <div style={s.choiceRow}>
              <button style={s.choiceBtn} onClick={() => handleConvRequest('coffee')}>
                <span style={{ fontSize: 32 }}>☕</span>
                <span>커피</span>
              </button>
              <button style={s.choiceBtn} onClick={() => handleConvRequest('cigarette')}>
                <span style={{ fontSize: 32 }}>🚬</span>
                <span>담배</span>
              </button>
            </div>
            <button style={s.cancelBtn} onClick={() => setConvChoice(null)}>취소</button>
          </div>
        </div>
      )}

      {convRequest && (
        <ConversationModal
          request={convRequest}
          onAccept={() => handleConvResponse(true)}
          onReject={() => handleConvResponse(false)}
        />
      )}

      {convActive && (
        <PrivateChat
          conversation={convActive}
          myId={stateRef.current.myId}
          socket={socket}
        />
      )}

      <ChatPanel
        messages={chatMessages}
        onSend={handleChat}
        open={chatOpen}
        onToggle={() => setChatOpen((o) => !o)}
      />
    </div>
  );
}

const s = {
  nearbyBar: {
    position: 'absolute',
    top: 16,
    left: '50%',
    transform: 'translateX(-50%)',
    background: 'rgba(6,182,212,0.12)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(6,182,212,0.4)',
    borderRadius: 40,
    padding: '8px 18px',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    zIndex: 10,
    boxShadow: '0 0 20px rgba(6,182,212,0.15)',
  },
  nearbyLabel: { color: '#22d3ee', fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap' },
  nearbyBtn: {
    background: 'rgba(6,182,212,0.18)',
    border: '1px solid rgba(6,182,212,0.45)',
    borderRadius: 20,
    color: '#fff',
    padding: '5px 14px',
    fontSize: 13,
    fontWeight: 500,
  },
  overlay: {
    position: 'absolute',
    inset: 0,
    zIndex: 30,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(0,0,0,0.45)',
    backdropFilter: 'blur(3px)',
  },
  choiceCard: {
    background: '#0f1117',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 22,
    padding: '30px 36px',
    textAlign: 'center',
    minWidth: 270,
  },
  choiceTo: { fontSize: 17, fontWeight: 700, color: '#e2e8f0', marginBottom: 24 },
  choiceRow: { display: 'flex', gap: 14, justifyContent: 'center', marginBottom: 16 },
  choiceBtn: {
    flex: 1,
    padding: '18px 14px',
    borderRadius: 16,
    border: '1px solid rgba(255,255,255,0.12)',
    background: 'rgba(255,255,255,0.05)',
    color: '#e2e8f0',
    fontSize: 14,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 7,
    transition: 'background 0.15s',
  },
  cancelBtn: {
    background: 'transparent',
    border: 'none',
    color: '#475569',
    fontSize: 13,
    padding: '4px 10px',
  },
};
