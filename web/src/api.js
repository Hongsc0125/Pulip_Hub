import { reactive } from 'vue';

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
  const res = await fetch(url, opts);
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
