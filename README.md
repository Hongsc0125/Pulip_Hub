# 풀잎 길드 아지트 (pulip_hub)

마비노기 모바일 던컨섭 Lv7 **풀잎 길드**용 웹 허브. 원본 단일 HTML(`guild-page.html`,
localStorage)을 **Vue 3 + Vite + daisyUI** 프론트엔드 + **Node/Express + PostgreSQL** 백엔드로
재구성해 데이터를 실 DB에 공유·영구 저장한다.

## 기능
- **길드 이벤트** — 운영자만 등록/삭제
- **정보 모음** — 텍스트 + 이미지(2MB 이하) 업로드
- **방명록** — 누구나 작성
- **뿔피리 메시지** — 모집 문구 자동 생성 + 특수문자 팔레트 + 50자 편집기 (클라이언트 전용)
- **건의함** — 좋아요(클라이언트당 1회) + 운영자 채택/삭제

## 구조
```
pulip_hub/
├─ web/      Vue 3 + Vite + daisyUI 프론트엔드
└─ server/   Node/Express + pg 백엔드 (REST API)
```

## 실행 (로컬)
DB는 라이브 PostgreSQL(`46.250.250.135:5444`, DB `pulip_hub`)에 직접 연결한다.
접속 정보는 `server/.env` 참고.

### 1) 백엔드
```bash
cd server
npm install
npm run start        # http://localhost:4100
```

### 2) 프론트엔드 (개발)
```bash
cd web
npm install
npm run dev          # http://localhost:5173 (/api 는 4100 으로 프록시)
```

### 프로덕션 빌드
```bash
cd web
npm run build        # web/dist 생성
```
`web/dist` 가 있으면 백엔드가 정적 파일 + SPA fallback 까지 서빙한다
→ 백엔드만 켜고 `http://localhost:4100` 접속.

## 운영자 로그인
헤더의 "운영자 로그인"에 `server/.env` 의 `ADMIN_PW`(기본 `guild1234`) 입력.
성공 시 12시간짜리 토큰을 발급받아 운영자 전용 동작(이벤트 등록, 삭제, 채택)이 활성화된다.

## DB 스키마
`events`, `info`, `guestbook`, `suggestions`, `suggestion_likes` — 상세는 서버 최초 셋업 시
생성됨. 재생성이 필요하면 `server/schema.sql` 참고.
