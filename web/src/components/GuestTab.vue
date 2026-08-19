<script setup>
import { ref, onMounted } from 'vue';
import { api, admin } from '../api.js';
import { fmtDateTime, linkify } from '../utils.js';

const list = ref([]);
const loading = ref(true);
const err = ref('');

const name = ref('');
const msg = ref('');
const saving = ref(false);

async function reload() {
  loading.value = true;
  err.value = '';
  try {
    list.value = await api.get('/api/guest');
  } catch (e) {
    err.value = e.message;
  } finally {
    loading.value = false;
  }
}
onMounted(reload);

async function add() {
  if (!name.value.trim() || !msg.value.trim()) return alert('닉네임과 메시지를 입력하세요.');
  saving.value = true;
  try {
    await api.post('/api/guest', { name: name.value, msg: msg.value });
    name.value = msg.value = '';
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
    await api.del(`/api/guest/${id}`);
    await reload();
  } catch (e) {
    alert(e.message);
  }
}
</script>

<template>
  <section>
    <h2 class="text-xl font-bold mb-1">방명록</h2>
    <p class="text-sm text-base-content/60 mb-4">누구나 자유롭게 한마디 남길 수 있어요.</p>

    <div class="card bg-base-100 border border-base-300 mb-6">
      <div class="card-body gap-3 p-5">
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">닉네임</span>
          <input v-model="name" type="text" placeholder="캐릭터 닉네임" class="input input-bordered bg-base-200" />
        </label>
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">메시지</span>
          <textarea v-model="msg" placeholder="인사, 소감, 안부 등 자유롭게" class="textarea textarea-bordered bg-base-200"></textarea>
        </label>
        <button class="btn btn-primary self-start" :disabled="saving" @click="add">방명록 남기기</button>
      </div>
    </div>

    <div v-if="loading" class="text-center text-base-content/60 py-10">불러오는 중…</div>
    <div v-else-if="err" class="alert alert-error text-sm">{{ err }}</div>
    <div v-else-if="!list.length" class="text-center text-base-content/60 py-10">첫 방명록을 남겨보세요!</div>

    <div v-else class="flex flex-col gap-3">
      <div v-for="g in list" :key="g.id" class="card bg-base-100 border border-base-300">
        <div class="card-body p-5 gap-1">
          <div><span class="text-primary font-semibold">{{ g.name }}</span></div>
          <div class="text-sm mt-1 whitespace-pre-wrap break-words" v-html="linkify(g.msg)"></div>
          <div class="text-xs text-base-content/60 flex items-center">
            {{ fmtDateTime(g.created_at) }}
            <button v-if="admin.isAdmin" class="btn btn-xs btn-ghost text-error ml-auto" @click="del(g.id)">삭제</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
