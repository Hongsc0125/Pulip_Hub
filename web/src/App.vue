<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { inject as injectVercelAnalytics } from '@vercel/analytics';
import logo from './assets/logo.png';
import { admin, login, logout, changePassword, trackVisit } from './api.js';
import EventsTab from './components/EventsTab.vue';
import InfoTab from './components/InfoTab.vue';
import GuestTab from './components/GuestTab.vue';
import HornTab from './components/HornTab.vue';
import SuggestTab from './components/SuggestTab.vue';
import StatsTab from './components/StatsTab.vue';

const tabs = [
  { id: 'events', label: '이벤트', comp: EventsTab },
  { id: 'info', label: '정보', comp: InfoTab },
  { id: 'guest', label: '방명록', comp: GuestTab },
  { id: 'horn', label: '뿔피리', comp: HornTab },
  { id: 'suggest', label: '건의함', comp: SuggestTab },
  { id: 'stats', label: '📊 통계', comp: StatsTab, adminOnly: true },
];
const visibleTabs = computed(() => tabs.filter((t) => !t.adminOnly || admin.isAdmin));
const active = ref('events');

// 로그아웃으로 통계 탭이 사라지면 첫 탭으로
watch(
  () => admin.isAdmin,
  (v) => {
    if (!v && active.value === 'stats') active.value = 'events';
  }
);

// 방문 트래킹: 최초 로드 + 탭 전환마다 (자체 통계)
onMounted(() => {
  trackVisit(active.value);
  injectVercelAnalytics(); // Vercel Analytics (배포 시에만 실제 수집)
});
watch(active, (id) => trackVisit(id));

const pw = ref('');
const busy = ref(false);
async function onLogin() {
  if (admin.isAdmin) {
    logout();
    return;
  }
  if (!pw.value) return;
  busy.value = true;
  try {
    await login(pw.value);
    pw.value = '';
  } catch (e) {
    alert(e.message || '로그인 실패');
  } finally {
    busy.value = false;
  }
}

// 비밀번호 변경 모달
const pwModal = ref(false);
const curPw = ref('');
const newPw = ref('');
const newPw2 = ref('');
const pwBusy = ref(false);

function openPwModal() {
  curPw.value = newPw.value = newPw2.value = '';
  pwModal.value = true;
}
async function submitPw() {
  if (!curPw.value) return alert('현재 비밀번호를 입력하세요.');
  if (newPw.value.length < 4) return alert('새 비밀번호는 4자 이상이어야 합니다.');
  if (newPw.value !== newPw2.value) return alert('새 비밀번호가 서로 일치하지 않습니다.');
  pwBusy.value = true;
  try {
    await changePassword(curPw.value, newPw.value);
    pwModal.value = false;
    alert('비밀번호가 변경됐어요.');
  } catch (e) {
    alert(e.message || '변경 실패');
  } finally {
    pwBusy.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen text-base-content pb-16">
    <!-- 헤더 -->
    <header
      class="border-b border-base-300"
      style="background: linear-gradient(135deg, #12291f, #141c18)"
    >
      <div class="max-w-3xl mx-auto px-4 py-4 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <img
            :src="logo"
            alt="길드 로고"
            class="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-white/15 shadow-md shrink-0"
          />
          <div class="min-w-0">
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight">
              풀잎 길드 <span class="text-primary">아지트</span>
            </h1>
            <p class="text-xs sm:text-sm text-base-content/60 mt-0.5 sm:mt-1">
              마비노기 모바일 던컨섭 Lv7 풀잎 길드원 공간
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <span v-if="admin.isAdmin" class="badge badge-secondary badge-sm font-semibold">
            운영자
          </span>
          <input
            v-if="!admin.isAdmin"
            v-model="pw"
            type="password"
            placeholder="운영자 비번"
            class="input input-sm input-bordered bg-base-200 w-24 sm:w-28"
            @keyup.enter="onLogin"
          />
          <button v-if="admin.isAdmin" class="btn btn-sm btn-ghost" @click="openPwModal">
            비번 변경
          </button>
          <button class="btn btn-sm" :class="{ 'btn-outline': admin.isAdmin }" :disabled="busy" @click="onLogin">
            {{ admin.isAdmin ? '로그아웃' : '로그인' }}
          </button>
        </div>
      </div>
    </header>

    <!-- 본문 -->
    <div class="max-w-3xl mx-auto px-4">
      <div
        role="tablist"
        class="tabs tabs-bordered my-4 sm:my-6 flex-nowrap overflow-x-auto no-scrollbar border-b border-base-300"
      >
        <button
          v-for="t in visibleTabs"
          :key="t.id"
          role="tab"
          class="tab shrink-0 whitespace-nowrap text-sm sm:text-base px-3 sm:px-4"
          :class="active === t.id ? 'tab-active text-primary font-semibold' : 'text-base-content/60'"
          @click="active = t.id"
        >
          {{ t.label }}
        </button>
      </div>

      <KeepAlive>
        <component :is="(visibleTabs.find((t) => t.id === active) || visibleTabs[0]).comp" />
      </KeepAlive>
    </div>

    <!-- 비밀번호 변경 모달 -->
    <div v-if="pwModal" class="modal modal-open">
      <div class="modal-box bg-base-100 border border-base-300">
        <h3 class="font-bold text-lg mb-4">운영자 비밀번호 변경</h3>
        <div class="flex flex-col gap-3">
          <label class="form-control">
            <span class="label-text text-base-content/60 mb-1">현재 비밀번호</span>
            <input v-model="curPw" type="password" class="input input-bordered bg-base-200" autocomplete="current-password" />
          </label>
          <label class="form-control">
            <span class="label-text text-base-content/60 mb-1">새 비밀번호 (4자 이상)</span>
            <input v-model="newPw" type="password" class="input input-bordered bg-base-200" autocomplete="new-password" />
          </label>
          <label class="form-control">
            <span class="label-text text-base-content/60 mb-1">새 비밀번호 확인</span>
            <input v-model="newPw2" type="password" class="input input-bordered bg-base-200" autocomplete="new-password" @keyup.enter="submitPw" />
          </label>
        </div>
        <div class="modal-action">
          <button class="btn btn-ghost" @click="pwModal = false">취소</button>
          <button class="btn btn-primary" :disabled="pwBusy" @click="submitPw">변경</button>
        </div>
      </div>
      <div class="modal-backdrop bg-black/50" @click="pwModal = false"></div>
    </div>
  </div>
</template>
