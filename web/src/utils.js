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
