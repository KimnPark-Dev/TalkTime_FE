# TalkTime FE

GPS 기반 실시간 대화 공간 — React 클라이언트

## 기술 스택

- React 18 + Vite
- Socket.IO Client
- CSS-in-JS (inline styles)

## 개발 환경

```bash
npm install
npm run dev       # http://localhost:5173
```

> Vite dev server가 `/socket.io` 요청을 `http://localhost:3001` 로 프록시합니다.  
> BE 서버를 먼저 실행해야 합니다.

## 빌드

```bash
npm run build     # dist/ 생성
npm run preview   # 빌드 결과 미리보기
```

## 프로젝트 구조

```
src/
├── App.jsx                      # 루트 — EnterScreen / GameWorld 전환
├── main.jsx                     # React 진입점
├── socket.js                    # Socket.IO 싱글톤 인스턴스
└── components/
    ├── EnterScreen.jsx          # 닉네임·성별·GPS 입력 → 입장
    ├── GameWorld.jsx            # 2D 메타버스 월드 메인 캔버스
    ├── ChatPanel.jsx            # 공개 채팅
    ├── ConversationModal.jsx    # 대화 요청/수락 UI
    ├── ConversationTimer.jsx    # 커피·담배 대화 타이머
    └── PrivateChat.jsx          # 1:1 귓속말
```

## 주요 흐름

1. **EnterScreen**: 성별·닉네임 입력 후 GPS 위치 획득 → 허브 미리보기 표시
2. **GameWorld**: `join_room` emit → 서버로부터 `room_snapshot` 수신 → 2D 월드 렌더링
3. **이동**: `move` emit → 서버가 다른 플레이어에게 `user_moved` 브로드캐스트
4. **대화**: `conversation_request` → 상대방 수락(`conversation_response`) → 30초 타이머

## GPS 허브

| 허브 ID | 이름 | 반경 |
|---------|------|------|
| hub-gbd | 강남 테헤란로 | 1.5 km |
| hub-cbd | 광화문 종로 | 2.0 km |
| hub-ybd | 여의도 영등포 | 1.5 km |
| hub-seocho | 서초 교대 | 1.5 km |
| hub-gdi | 구로 가산디지털단지 | 1.5 km |

허브 범위 밖이거나 GPS 권한이 없으면 서울 공용 공간(`hub-seoul`)으로 배정됩니다.

## 관련 레포

- BE: [TalkTime_BE](https://github.com/KimnPark-Dev/TalkTime_BE)
