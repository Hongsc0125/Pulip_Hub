-- pulip_hub schema
CREATE TABLE IF NOT EXISTS events (
  id          BIGSERIAL PRIMARY KEY,
  title       TEXT        NOT NULL,
  start_date  DATE        NOT NULL,
  end_date    DATE        NOT NULL,
  body        TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS info (
  id          BIGSERIAL PRIMARY KEY,
  body        TEXT        NOT NULL DEFAULT '',
  img         TEXT        NOT NULL DEFAULT '',   -- base64 data URL, optional
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guestbook (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  msg         TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS suggestions (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT        NOT NULL,
  body        TEXT        NOT NULL,
  adopted     BOOLEAN     NOT NULL DEFAULT false,
  likes       INTEGER     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- one like per client per suggestion
CREATE TABLE IF NOT EXISTS suggestion_likes (
  suggestion_id BIGINT NOT NULL REFERENCES suggestions(id) ON DELETE CASCADE,
  client_id     TEXT   NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (suggestion_id, client_id)
);

-- 운영자 비밀번호 (해시만 저장, 단일 행 id=1). 평문/ENV 저장 안 함.
CREATE TABLE IF NOT EXISTS admin_auth (
  id          SMALLINT    PRIMARY KEY DEFAULT 1,
  pw_hash     TEXT        NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT admin_auth_singleton CHECK (id = 1)
);

-- 방문 로그 (사이트 통계용)
CREATE TABLE IF NOT EXISTS visits (
  id            BIGSERIAL PRIMARY KEY,
  visitor       TEXT        NOT NULL DEFAULT '',   -- client_id (고유 방문자)
  session       TEXT        NOT NULL DEFAULT '',   -- 세션(탭 로드 단위)
  path          TEXT        NOT NULL DEFAULT '',   -- 탭/경로
  referrer      TEXT        NOT NULL DEFAULT '',
  referrer_host TEXT        NOT NULL DEFAULT '',
  ua            TEXT        NOT NULL DEFAULT '',
  browser       TEXT        NOT NULL DEFAULT '',
  os            TEXT        NOT NULL DEFAULT '',
  device        TEXT        NOT NULL DEFAULT '',
  lang          TEXT        NOT NULL DEFAULT '',
  tz            TEXT        NOT NULL DEFAULT '',
  screen        TEXT        NOT NULL DEFAULT '',
  ip            TEXT        NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_visits_created ON visits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visits_visitor ON visits(visitor);

CREATE INDEX IF NOT EXISTS idx_events_start ON events(start_date DESC);
CREATE INDEX IF NOT EXISTS idx_info_created ON info(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_guest_created ON guestbook(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_suggest_sort ON suggestions(adopted DESC, likes DESC, created_at DESC);
