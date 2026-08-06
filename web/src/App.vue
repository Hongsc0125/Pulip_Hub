<script setup>
import { ref } from 'vue';
import logo from './assets/logo.png';
import { admin, login, logout } from './api.js';
import EventsTab from './components/EventsTab.vue';
import InfoTab from './components/InfoTab.vue';
import GuestTab from './components/GuestTab.vue';
import HornTab from './components/HornTab.vue';
import SuggestTab from './components/SuggestTab.vue';

const tabs = [
  { id: 'events', label: '길드 이벤트', comp: EventsTab },
  { id: 'info', label: '정보 모음', comp: InfoTab },
  { id: 'guest', label: '방명록', comp: GuestTab },
  { id: 'horn', label: '뿔피리 메시지', comp: HornTab },
  { id: 'suggest', label: '건의함', comp: SuggestTab },
];
const active = ref('events');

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
</script>

<template>
  <div class="min-h-screen text-base-content pb-16">
    <!-- 헤더 -->
    <header
      class="border-b border-base-300"
      style="background: linear-gradient(135deg, #12291f, #141c18)"
    >
      <div class="max-w-3xl mx-auto px-4 py-6 flex items-center justify-between gap-3 flex-wrap">
        <div class="flex items-center gap-4 min-w-[200px] flex-1">
          <img
            :src="logo"
            alt="길드 로고"
            class="w-16 h-16 rounded-2xl object-cover border-2 border-white/15 shadow-md shrink-0"
          />
          <div>
            <h1 class="text-2xl font-bold tracking-tight">
              풀잎 길드 <span class="text-primary">아지트</span>
            </h1>
            <p class="text-sm text-base-content/60 mt-1">
              마비노기 모바일 던컨섭 Lv7 풀잎 길드원을 위한 공간입니다.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span v-if="admin.isAdmin" class="badge badge-secondary badge-sm font-semibold">
            운영자 모드
          </span>
          <input
            v-if="!admin.isAdmin"
            v-model="pw"
            type="password"
            placeholder="운영자 비번"
            class="input input-sm input-bordered bg-base-200 w-28"
            @keyup.enter="onLogin"
          />
          <button class="btn btn-sm" :class="{ 'btn-outline': admin.isAdmin }" :disabled="busy" @click="onLogin">
            {{ admin.isAdmin ? '운영자 로그아웃' : '운영자 로그인' }}
          </button>
        </div>
      </div>
    </header>

    <!-- 본문 -->
    <div class="max-w-3xl mx-auto px-4">
      <div role="tablist" class="tabs tabs-bordered my-6 flex-wrap">
        <button
          v-for="t in tabs"
          :key="t.id"
          role="tab"
          class="tab text-base"
          :class="active === t.id ? 'tab-active text-primary font-semibold' : 'text-base-content/60'"
          @click="active = t.id"
        >
          {{ t.label }}
        </button>
      </div>

      <KeepAlive>
        <component :is="tabs.find((t) => t.id === active).comp" />
      </KeepAlive>
    </div>
  </div>
</template>
