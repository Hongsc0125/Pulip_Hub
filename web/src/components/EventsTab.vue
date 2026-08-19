<script setup>
import { ref, onMounted } from 'vue';
import { api, admin } from '../api.js';
import { period, linkify } from '../utils.js';

const list = ref([]);
const loading = ref(true);
const err = ref('');

const title = ref('');
const start = ref('');
const end = ref('');
const body = ref('');
const saving = ref(false);

async function reload() {
  loading.value = true;
  err.value = '';
  try {
    list.value = await api.get('/api/events');
  } catch (e) {
    err.value = e.message;
  } finally {
    loading.value = false;
  }
}
onMounted(reload);

async function add() {
  if (!title.value.trim()) return alert('이벤트명을 입력하세요.');
  saving.value = true;
  try {
    await api.post('/api/events', {
      title: title.value,
      start: start.value,
      end: end.value,
      body: body.value,
    });
    title.value = start.value = end.value = body.value = '';
    await reload();
  } catch (e) {
    alert(e.message);
  } finally {
    saving.value = false;
  }
}

async function del(id) {
  if (!confirm('삭제할까요?')) return;
  try {
    await api.del(`/api/events/${id}`);
    await reload();
  } catch (e) {
    alert(e.message);
  }
}
</script>

<template>
  <section>
    <h2 class="text-xl font-bold mb-1">길드 이벤트</h2>
    <p class="text-sm text-base-content/60 mb-4">
      길드 자체 이벤트 일정입니다. 등록은 <b>운영자만</b> 가능해요.
    </p>

    <div v-if="admin.isAdmin" class="alert alert-success/10 border border-secondary text-secondary text-sm mb-5 py-2">
      운영자 모드 · 이벤트를 등록할 수 있습니다.
    </div>
    <div v-else class="rounded-xl border border-dashed border-base-300 bg-base-200 text-base-content/60 text-sm text-center py-3 mb-5">
      이벤트 등록은 운영자 전용입니다. 상단에서 운영자 로그인하세요.
    </div>

    <div v-if="admin.isAdmin" class="card bg-base-100 border border-base-300 mb-6">
      <div class="card-body gap-3 p-5">
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">이벤트명</span>
          <input v-model="title" type="text" placeholder="예: 주말 레이드 파티 모집" class="input input-bordered bg-base-200" />
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="form-control">
            <span class="label-text text-base-content/60 mb-1">시작 날짜</span>
            <input v-model="start" type="date" class="input input-bordered bg-base-200" />
          </label>
          <label class="form-control">
            <span class="label-text text-base-content/60 mb-1">종료 날짜</span>
            <input v-model="end" type="date" class="input input-bordered bg-base-200" />
          </label>
        </div>
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">상세 내용</span>
          <textarea v-model="body" placeholder="참여 방법, 보상 등" class="textarea textarea-bordered bg-base-200 min-h-20"></textarea>
        </label>
        <button class="btn btn-accent self-start" :disabled="saving" @click="add">이벤트 등록</button>
      </div>
    </div>

    <div v-if="loading" class="text-center text-base-content/60 py-10">불러오는 중…</div>
    <div v-else-if="err" class="alert alert-error text-sm">{{ err }}</div>
    <div v-else-if="!list.length" class="text-center text-base-content/60 py-10">등록된 이벤트가 없습니다.</div>

    <div v-else class="flex flex-col gap-3">
      <div v-for="e in list" :key="e.id" class="card bg-base-100 border border-base-300">
        <div class="card-body p-5 gap-1">
          <div class="flex items-start gap-2 font-semibold">
            <span class="badge badge-accent badge-sm shrink-0 whitespace-nowrap mt-0.5">이벤트</span>
            <span class="min-w-0 break-words">{{ e.title }}</span>
          </div>
          <div v-if="e.body" class="text-sm mt-1 whitespace-pre-wrap break-words" v-html="linkify(e.body)"></div>
          <div class="text-xs text-base-content/60 mt-2 flex items-center">
            📅 {{ period(e.start, e.end) }}
            <button v-if="admin.isAdmin" class="btn btn-xs btn-ghost text-error ml-auto" @click="del(e.id)">삭제</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
