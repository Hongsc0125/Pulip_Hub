<script setup>
import { ref, computed, onMounted } from 'vue';
import { api } from '../api.js';

const PATH_LABEL = {
  events: '이벤트',
  info: '정보',
  guest: '방명록',
  horn: '뿔피리',
  suggest: '건의함',
  stats: '통계',
};
const labelPath = (p) => PATH_LABEL[p] || p || '(없음)';

const days = ref(7);
const loading = ref(true);
const err = ref('');

const summary = ref({});
const series = ref([]);
const content = ref({});
const recent = ref([]);
const dims = ref({}); // { path:[], browser:[], os:[], device:[], referrer:[], lang:[] }

const DIM_META = [
  { key: 'path', title: '탭별 조회', kind: 'path' },
  { key: 'referrer', title: '유입 경로', kind: 'text' },
  { key: 'browser', title: '브라우저', kind: 'text' },
  { key: 'os', title: '운영체제', kind: 'text' },
  { key: 'device', title: '디바이스', kind: 'text' },
  { key: 'lang', title: '언어', kind: 'text' },
];

async function reload() {
  loading.value = true;
  err.value = '';
  try {
    const d = days.value;
    const [s, ser, c, rec, ...bd] = await Promise.all([
      api.get(`/api/stats/summary?days=${d}`),
      api.get(`/api/stats/series?days=${d}`),
      api.get('/api/stats/content'),
      api.get('/api/stats/recent?limit=25'),
      ...DIM_META.map((m) => api.get(`/api/stats/breakdown?dim=${m.key}&days=${d}&limit=8`)),
    ]);
    summary.value = s;
    series.value = ser;
    content.value = c;
    recent.value = rec;
    const obj = {};
    DIM_META.forEach((m, i) => (obj[m.key] = bd[i]));
    dims.value = obj;
  } catch (e) {
    err.value = e.message;
  } finally {
    loading.value = false;
  }
}
onMounted(reload);
function setDays(d) {
  days.value = d;
  reload();
}

const num = (v) => Number(v || 0).toLocaleString('ko-KR');

// ----- SVG 시계열 차트 -----
const CH = { w: 720, h: 220, pad: 28, padB: 34 };
const chart = computed(() => {
  const data = series.value;
  if (!data.length) return null;
  const maxPv = Math.max(1, ...data.map((d) => d.pv));
  const iw = CH.w - CH.pad * 2;
  const ih = CH.h - CH.pad - CH.padB;
  const n = data.length;
  const bw = Math.max(2, (iw / n) * 0.6);
  const step = iw / n;
  const y = (v) => CH.pad + ih - (v / maxPv) * ih;
  const bars = data.map((d, i) => {
    const cx = CH.pad + step * i + step / 2;
    return { x: cx - bw / 2, y: y(d.pv), w: bw, h: CH.pad + ih - y(d.pv), cx, ...d };
  });
  const line = data.map((d, i) => `${CH.pad + step * i + step / 2},${y(d.uv)}`).join(' ');
  // x축 라벨: 최대 6개
  const labelIdx = [];
  const stepL = Math.max(1, Math.ceil(n / 6));
  for (let i = 0; i < n; i += stepL) labelIdx.push(i);
  if (labelIdx[labelIdx.length - 1] !== n - 1) labelIdx.push(n - 1);
  return { bars, line, maxPv, baseY: CH.pad + ih, labels: labelIdx.map((i) => ({ x: CH.pad + step * i + step / 2, t: data[i].date.slice(5) })) };
});

const hover = ref(null);

function barMax(list) {
  return Math.max(1, ...(list || []).map((x) => x.pv));
}
</script>

<template>
  <section>
    <div class="flex items-center justify-between flex-wrap gap-2 mb-1">
      <h2 class="text-xl font-bold">사이트 통계</h2>
      <div class="flex items-center gap-2">
        <div class="inline-flex items-center gap-1 rounded-full bg-base-200 border border-base-300 p-1">
          <button
            v-for="d in [7, 30, 90]"
            :key="d"
            class="px-3.5 py-1 rounded-full text-sm font-semibold transition-colors"
            :class="days === d
              ? 'bg-primary text-primary-content shadow-sm'
              : 'text-base-content/60 hover:text-base-content'"
            @click="setDays(d)"
          >{{ d }}일</button>
        </div>
        <button
          class="btn btn-sm btn-circle btn-ghost text-base-content/60"
          :class="{ 'animate-spin': loading }"
          :disabled="loading"
          title="새로고침"
          @click="reload"
        >↻</button>
      </div>
    </div>
    <p class="text-sm text-base-content/60 mb-4">
      최근 {{ days }}일 기준. 방문자는 브라우저 단위 고유 식별, 페이지뷰는 탭 전환 포함 조회 수.
    </p>

    <div v-if="err" class="alert alert-error text-sm mb-4">{{ err }}</div>

    <!-- KPI -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">방문자 ({{ days }}일)</div>
        <div class="text-2xl font-bold text-primary">{{ num(summary.uv) }}</div>
      </div></div>
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">페이지뷰 ({{ days }}일)</div>
        <div class="text-2xl font-bold">{{ num(summary.pv) }}</div>
      </div></div>
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">오늘 방문자</div>
        <div class="text-2xl font-bold text-secondary">{{ num(summary.uv_today) }}</div>
      </div></div>
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">오늘 페이지뷰</div>
        <div class="text-2xl font-bold">{{ num(summary.pv_today) }}</div>
      </div></div>
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">세션 ({{ days }}일)</div>
        <div class="text-2xl font-bold">{{ num(summary.sessions) }}</div>
      </div></div>
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">누적 방문자</div>
        <div class="text-2xl font-bold">{{ num(summary.uv_all) }}</div>
      </div></div>
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">누적 페이지뷰</div>
        <div class="text-2xl font-bold">{{ num(summary.pv_all) }}</div>
      </div></div>
      <div class="card bg-base-100 border border-base-300"><div class="card-body p-4">
        <div class="text-xs text-base-content/60">방문당 페이지뷰</div>
        <div class="text-2xl font-bold">{{ summary.uv > 0 ? (summary.pv / summary.uv).toFixed(1) : '0.0' }}</div>
      </div></div>
    </div>

    <!-- 시계열 차트 -->
    <div class="card bg-base-100 border border-base-300 mb-5">
      <div class="card-body p-4">
        <div class="flex items-center gap-4 mb-2 text-xs">
          <span class="flex items-center gap-1"><span class="inline-block w-3 h-3 rounded-sm bg-primary"></span>페이지뷰</span>
          <span class="flex items-center gap-1"><span class="inline-block w-3 h-0.5 bg-accent"></span>방문자</span>
          <span v-if="hover" class="ml-auto text-base-content/70">{{ hover.date }} · PV {{ hover.pv }} · UV {{ hover.uv }}</span>
        </div>
        <div v-if="loading" class="text-center text-base-content/60 py-16">불러오는 중…</div>
        <svg v-else-if="chart" :viewBox="`0 0 ${CH.w} ${CH.h}`" class="w-full" style="max-height:240px" @mouseleave="hover = null">
          <line :x1="CH.pad" :y1="chart.baseY" :x2="CH.w - CH.pad" :y2="chart.baseY" stroke="currentColor" stroke-opacity="0.2" />
          <g v-for="(b, i) in chart.bars" :key="i">
            <rect :x="b.x" :y="b.y" :width="b.w" :height="b.h" rx="2" fill="#0DB376" :fill-opacity="hover && hover.date === b.date ? 1 : 0.75" @mouseenter="hover = b" />
          </g>
          <polyline :points="chart.line" fill="none" stroke="#efb44f" stroke-width="2" stroke-linejoin="round" />
          <text v-for="(l, i) in chart.labels" :key="'l' + i" :x="l.x" :y="CH.h - 12" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.55">{{ l.t }}</text>
          <text :x="CH.pad" :y="CH.pad - 8" font-size="10" fill="currentColor" fill-opacity="0.5">최대 {{ chart.maxPv }}</text>
        </svg>
        <div v-else class="text-center text-base-content/60 py-16">데이터 없음</div>
      </div>
    </div>

    <!-- 분석 항목 (브레이크다운) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
      <div v-for="m in DIM_META" :key="m.key" class="card bg-base-100 border border-base-300">
        <div class="card-body p-4">
          <div class="font-semibold text-sm mb-2">{{ m.title }}</div>
          <div v-if="!(dims[m.key] && dims[m.key].length)" class="text-xs text-base-content/50 py-2">데이터 없음</div>
          <div v-else class="flex flex-col gap-1.5">
            <div v-for="(row, i) in dims[m.key]" :key="i" class="relative">
              <div class="flex justify-between text-xs mb-0.5">
                <span class="truncate pr-2">{{ m.kind === 'path' ? labelPath(row.label) : row.label }}</span>
                <span class="text-base-content/60 shrink-0">{{ num(row.pv) }} · {{ num(row.uv) }}명</span>
              </div>
              <div class="h-1.5 rounded bg-base-300 overflow-hidden">
                <div class="h-full bg-primary/70" :style="{ width: (row.pv / barMax(dims[m.key]) * 100) + '%' }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 콘텐츠 현황 -->
    <div class="card bg-base-100 border border-base-300 mb-5">
      <div class="card-body p-4">
        <div class="font-semibold text-sm mb-3">콘텐츠 현황</div>
        <div class="grid grid-cols-3 sm:grid-cols-6 gap-3 text-center">
          <div><div class="text-lg font-bold">{{ num(content.events) }}</div><div class="text-xs text-base-content/60">이벤트</div></div>
          <div><div class="text-lg font-bold">{{ num(content.info) }}</div><div class="text-xs text-base-content/60">정보</div></div>
          <div><div class="text-lg font-bold">{{ num(content.guest) }}</div><div class="text-xs text-base-content/60">방명록</div></div>
          <div><div class="text-lg font-bold">{{ num(content.suggest) }}</div><div class="text-xs text-base-content/60">건의</div></div>
          <div><div class="text-lg font-bold text-secondary">{{ num(content.adopted) }}</div><div class="text-xs text-base-content/60">채택</div></div>
          <div><div class="text-lg font-bold text-error">{{ num(content.likes) }}</div><div class="text-xs text-base-content/60">좋아요</div></div>
        </div>
      </div>
    </div>

    <!-- 최근 방문 -->
    <div class="card bg-base-100 border border-base-300">
      <div class="card-body p-4">
        <div class="font-semibold text-sm mb-2">최근 방문</div>
        <div v-if="!recent.length" class="text-xs text-base-content/50 py-2">기록 없음</div>
        <div v-else class="overflow-x-auto">
          <table class="table table-xs [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
            <thead>
              <tr class="text-base-content/60">
                <th>시각</th><th>탭</th><th>유입</th><th>브라우저</th><th>OS</th><th>기기</th><th>언어</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in recent" :key="i">
                <td>{{ r.t }}</td>
                <td>{{ labelPath(r.path) }}</td>
                <td class="max-w-[160px] truncate">{{ r.referrer_host }}</td>
                <td>{{ r.browser }}</td>
                <td>{{ r.os }}</td>
                <td>{{ r.device }}</td>
                <td>{{ r.lang }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</template>
