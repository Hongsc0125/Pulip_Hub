// 매우 단순한 User-Agent 파서 (브라우저/OS/디바이스). 외부 의존성 없음.
export function parseUA(ua = '') {
  const s = ua || '';
  let browser = '기타';
  let os = '기타';
  let device = 'desktop';

  // OS
  if (/Windows NT/i.test(s)) os = 'Windows';
  else if (/iPhone/i.test(s)) os = 'iOS';
  else if (/iPad/i.test(s)) os = 'iPadOS';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Mac OS X/i.test(s)) os = 'macOS';
  else if (/CrOS/i.test(s)) os = 'ChromeOS';
  else if (/Linux/i.test(s)) os = 'Linux';

  // device
  if (/iPad|Tablet/i.test(s)) device = 'tablet';
  else if (/Mobi|iPhone|Android.*Mobile/i.test(s)) device = 'mobile';
  else if (/Android/i.test(s)) device = 'tablet';

  // browser (순서 중요 — 파생 브라우저 먼저)
  if (/KAKAOTALK/i.test(s)) browser = 'KakaoTalk';
  else if (/NAVER|Whale/i.test(s)) browser = 'Whale';
  else if (/SamsungBrowser/i.test(s)) browser = 'Samsung Internet';
  else if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/FxiOS|Firefox\//i.test(s)) browser = 'Firefox';
  else if (/CriOS|Chrome\//i.test(s)) browser = 'Chrome';
  else if (/Safari\//i.test(s)) browser = 'Safari';

  return { browser, os, device };
}

export function refHost(referrer = '') {
  if (!referrer) return '(직접 방문)';
  try {
    const h = new URL(referrer).hostname.replace(/^www\./, '');
    return h || '(직접 방문)';
  } catch {
    return '(직접 방문)';
  }
}
