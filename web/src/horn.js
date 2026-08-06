// 뿔피리 메시지: 특수문자 팔레트 / 템플릿 / 자동 생성 로직 (원본 guild-page.html 이식)

export const HORN_CHARS =
  '─━│┃「」『』【】〔〕《》〈〉★☆♥♡♪♬♩♭♯♠♣♤♧●◆■▲▼▶◀△▽○◇□▷◁◈◐◑◎⊙→↗↘⇒··•˙°˚…※＊±×÷№♨˘()ω^~U_<>';

const HORN_ALLOWED_PUNCT = new Set(Array.from(HORN_CHARS));

// 허용: 한글, 영문, 숫자, 공백/줄바꿈, 이모지, 지정 특수문자. 그 외 일반 기호 차단.
export function hornCharOk(ch) {
  if (ch === ' ' || ch === '\n' || ch === '\t') return true;
  if (HORN_ALLOWED_PUNCT.has(ch)) return true;
  if ('/.,:!?+＾（）｜'.includes(ch)) return true;
  if (/[0-9A-Za-z가-힣ᄀ-ᇿ㄰-㆏]/.test(ch)) return true;
  const cp = ch.codePointAt(0);
  if (cp >= 0x1f000) return true;
  if (cp >= 0x2600 && cp <= 0x27bf) return true; // 기타 기호·딩벳
  if (cp >= 0x2190 && cp <= 0x21ff) return true; // 화살표
  if (cp === 0x2764 || cp === 0xfe0f || cp === 0x200d) return true; // 하트/VS16/ZWJ
  return false;
}

export function hornFilter(s, n = 50) {
  return Array.from(s).filter(hornCharOk).slice(0, n).join('');
}

export function hornLen(s) {
  return Array.from(s).length;
}

export const HORN_TEMPLATES = [
  `▶ 풀잎길드 모집 (30/36)
▷ 8.5+ 친목
▷ 매너·친목 중시`,
  `♪♬━━━━♬♪
│  풀잎 어서와  │
│  8.5+ 함께해 │
♪♬━━━━♬♪`,
  `★☆ 풀잎길드 ☆★
▷ 8.5+ 친목 위주
▷ 같이 성장해요 ♡`,
  `◈─◇─◈ 모집 ◈─◇─◈
♧ 던컨섭 Lv7 풀잎
♧ 즐겜 길드원 모집`,
  `（＾ω＾） 풀잎 모여라
▷ 친목·파티 활발
▷ 8.5+ 우대 ♬`,
];

// ===== 자동 생성 =====
export function genHornMessages({ lv = '8.5+', cur = '', max = '' } = {}) {
  const name = '풀잎';
  const count = cur && max ? `${cur}/${max}` : '';
  const CONTACT = '문의 : 김밍밍';

  const MOODS = [
    '친목·매너 중시', '즐겜·소통 위주', '화기애애 분위기', '매너 좋은 분', '오래 함께할 분',
    '같이 성장해요', '편하게 소통해요', '꾸준히 즐겜', '활발한 분 환영', '부캐 많은 분 환영', '어/레 같이해요',
  ];
  const HELLO = ['어서와', '모여라', '함께해요', '같이가요', '놀러와'];
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const pick = (a, n) => {
    const p = [...a];
    const o = [];
    while (o.length < n && p.length) o.push(p.splice(Math.floor(Math.random() * p.length), 1)[0]);
    return o;
  };

  const TEMPLATES = [
    () => { const m = pick(MOODS, 2); return [`Lv7<${name}>`, `${lv} / 함선완`, `${m[0]} ${m[1]}`, `문의환영!`]; },
    () => [`Lv7<${name}>과 함께할 길드원 모집중!`, `${lv}${count ? ' ' + count : ''}`],
    () => { const m = pick(MOODS, 2); return [`○${name}○`, `${lv}${count ? ' ' + count : ''}`, `Lv7 함선완`, `${m[0]}!`, `${m[1]}`]; },
    () => { const m = pick(MOODS, 2); return [`▶ ${name}길드 모집${count ? ' (' + count + ')' : ''}`, `▷ ${lv} 함선완`, `▷ ${m[0]}`, `▷ ${m[1]}`]; },
    () => [`♪♬━━━━━♬♪`, `${name} ${rnd(HELLO)}!`, `Lv7 / ${lv} 함선완`, `♪♬━━━━━♬♪`],
    () => { const m = pick(MOODS, 2); return [`★☆ ${name} ☆★`, `Lv7 / ${lv}${count ? ' / ' + count : ''}`, `▷ ${m[0]}`, `▷ ${m[1]}`]; },
    () => { const m = pick(MOODS, 1); return [`◈─◇─◈ ${name} ◈─◇─◈`, `♧ Lv7 / ${lv} 함선완`, `♧ ${m[0]}`, `♧ 길드원 모집${count ? ' ' + count : ''}`]; },
    () => { const m = pick(MOODS, 2); return [`（＾ω＾） ${name} ${rnd(HELLO)}`, `Lv7 / ${lv} 함선완`, `▷ ${m[0]}`, `▷ ${m[1]}`]; },
    () => { const m = pick(MOODS, 1); return [`【${name}】 길드원 모집`, `Lv7 던컨섭 / ${lv}`, `${count ? count + ' / ' : ''}${m[0]}`]; },
    () => { const m = pick(MOODS, 2); return [`♡ ${name} 길드 ♡`, `${lv} 함선완${count ? ' ' + count : ''}`, `${m[0]} · ${m[1]}`]; },
    () => { const m = pick(MOODS, 1); return [`▶▷ ${name} 모집중 ◁◀`, `Lv7 / ${lv}`, `${m[0]} / 함선완`, count ? `정원 ${count}` : '']; },
    () => { const m = pick(MOODS, 2); return [`☆° ${name} °☆`, `Lv7<${name}> ${lv}`, `▷ ${m[0]}`, `▷ ${m[1]} ♬`]; },
  ];

  const chosen = pick(TEMPLATES, 5);
  const contactLine = CONTACT;
  const budget = 50 - hornLen('\n' + contactLine);

  return chosen.map((fn) => {
    const rawLines = fn().filter(Boolean).map((l) => hornFilter(l));
    const kept = [];
    let used = 0;
    for (const line of rawLines) {
      const add = (kept.length ? 1 : 0) + hornLen(line);
      if (used + add <= budget) {
        kept.push(line);
        used += add;
      }
    }
    if (!kept.length && rawLines.length) kept.push(hornFilter(rawLines[0], budget));
    return kept.join('\n') + '\n' + contactLine;
  });
}
