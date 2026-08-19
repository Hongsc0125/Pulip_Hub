// 날짜 표기 유틸
export function fmtDate(d) {
  // 'YYYY-MM-DD' -> 'YYYY.MM.DD'
  return d ? d.replace(/-/g, '.') : '';
}

export function fmtDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('ko-KR');
  } catch {
    return iso;
  }
}

export function period(start, end) {
  return start === end ? fmtDate(start) : `${fmtDate(start)} ~ ${fmtDate(end)}`;
}

// 텍스트 HTML 이스케이프 후 URL(http/https/www)을 클릭 가능한 링크로 변환.
// v-html 로 렌더링. 사용자 입력을 먼저 이스케이프하므로 XSS 안전.
export function linkify(text) {
  const esc = (text || '').replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  );
  return esc.replace(/((?:https?:\/\/|www\.)[^\s<]+)/gi, (m) => {
    const trail = (m.match(/[)\].,!?;]+$/) || [''])[0]; // 끝 문장부호는 링크에서 제외
    const url = trail ? m.slice(0, -trail.length) : m;
    const href = url.toLowerCase().startsWith('www.') ? 'https://' + url : url;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer" class="link link-primary break-all">${url}</a>${trail}`;
  });
}
