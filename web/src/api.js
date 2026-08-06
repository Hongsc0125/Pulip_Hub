import { reactive } from 'vue';

// API 베이스 URL. 로컬 개발은 비워두면 vite 프록시(/api)로 감.
// Vercel 등 프론트만 배포할 땐 백엔드 절대 URL 지정 (예: https://harmari.duckdns.org/pulip)
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');

// 관리자 토큰 / 클라이언트 식별자
const TOKEN_KEY = 'pulip_admin_token';
const CLIENT_KEY = 'pulip_client_id';

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'c-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function clientId() {
  let id = localStorage.getItem(CLIENT_KEY);
  if (!id) {
    id = uuid();
    localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

// 전역 관리자 상태
export const admin = reactive({
  token: localStorage.getItem(TOKEN_KEY) || '',
  get isAdmin() {
    return !!this.token;
  },
});

function authHeaders() {
  return admin.token ? { Authorization: `Bearer ${admin.token}` } : {};
}

async function request(method, url, body) {
  const opts = { method, headers: { ...authHeaders() } };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(API_BASE + url, opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* no body */
  }
  if (!res.ok) {
    if (res.status === 401 && admin.token) logout(); // 만료 토큰 정리
    throw new Error((data && data.error) || `요청 실패 (${res.status})`);
  }
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b) => request('POST', u, b),
  del: (u) => request('DELETE', u),
};

export async function login(password) {
  const data = await request('POST', '/api/admin/login', { password });
  admin.token = data.token;
  localStorage.setItem(TOKEN_KEY, data.token);
  return true;
}

export function logout() {
  admin.token = '';
  localStorage.removeItem(TOKEN_KEY);
}

export async function changePassword(current, next) {
  await request('POST', '/api/admin/password', { current, next });
  return true;
}

/* ---------------- 방문 트래킹 ---------------- */
const SID_KEY = 'pulip_sid';
function sessionId() {
  let s = sessionStorage.getItem(SID_KEY);
  if (!s) {
    s = uuid();
    sessionStorage.setItem(SID_KEY, s);
  }
  return s;
}

export function trackVisit(path) {
  try {
    // 자동화(봇/테스트) · 로컬 개발 트래픽은 통계에서 제외
    if (navigator.webdriver) return;
    const host = location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') return;

    const body = JSON.stringify({
      visitor: clientId(),
      session: sessionId(),
      path,
      referrer: document.referrer || '',
      lang: navigator.language || '',
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      webdriver: !!navigator.webdriver,
    });
    fetch(API_BASE + '/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* 트래킹 실패는 무시 */
  }
}
