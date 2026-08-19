<script setup>
import { ref, onMounted } from 'vue';
import { api, admin, clientId } from '../api.js';
import { fmtDateTime, linkify } from '../utils.js';

const list = ref([]);
const loading = ref(true);
const err = ref('');

const name = ref('');
const body = ref('');
const saving = ref(false);

async function reload() {
  loading.value = true;
  err.value = '';
  try {
    list.value = await api.get(`/api/suggest?clientId=${encodeURIComponent(clientId())}`);
  } catch (e) {
    err.value = e.message;
  } finally {
    loading.value = false;
  }
}
onMounted(reload);

async function add() {
  if (!name.value.trim() || !body.value.trim()) return alert('닉네임과 내용을 입력하세요.');
  saving.value = true;
  try {
    await api.post('/api/suggest', { name: name.value, body: body.value });
    name.value = body.value = '';
    await reload();
  } catch (e) {
    alert(e.message);
  } finally {
    saving.value = false;
  }
}

async function like(s) {
  if (s.liked) return;
  try {
    const r = await api.post(`/api/suggest/${s.id}/like`, { clientId: clientId() });
    s.likes = r.likes;
    s.liked = true;
  } catch (e) {
    alert(e.message);
  }
}

async function toggleAdopt(s) {
  try {
    const r = await api.post(`/api/suggest/${s.id}/adopt`);
    s.adopted = r.adopted;
    await reload(); // 정렬 갱신
  } catch (e) {
    alert(e.message);
  }
}

async function del(id) {
  if (!confirm('삭제할까요?')) return;
  try {
    await api.del(`/api/suggest/${id}`);
    await reload();
  } catch (e) {
    alert(e.message);
  }
}
</script>

<template>
  <section>
    <h2 class="text-xl font-bold mb-1">건의함</h2>
    <p class="text-sm text-base-content/60 mb-4">
      길드에 바라는 점이나 아이디어를 자유롭게 남겨주세요. 마음에 드는 건의엔 <b>♥ 좋아요</b>를
      누를 수 있고, 좋은 아이디어가
      <b class="text-primary">채택되면 보상이 있어요!</b> 채택은 운영자 논의를 통해 정해집니다.
    </p>

    <div class="card bg-base-100 border border-base-300 mb-6">
      <div class="card-body gap-3 p-5">
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">닉네임</span>
          <input v-model="name" type="text" placeholder="캐릭터 닉네임" class="input input-bordered bg-base-200" />
        </label>
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">아이디어 / 건의 내용</span>
          <textarea v-model="body" placeholder="예: 주말마다 길드 미니게임 이벤트 열기" class="textarea textarea-bordered bg-base-200 min-h-24"></textarea>
        </label>
        <button class="btn btn-primary self-start" :disabled="saving" @click="add">건의하기</button>
      </div>
    </div>

    <div v-if="loading" class="text-center text-base-content/60 py-10">불러오는 중…</div>
    <div v-else-if="err" class="alert alert-error text-sm">{{ err }}</div>
    <div v-else-if="!list.length" class="text-center text-base-content/60 py-10">첫 건의를 남겨보세요!</div>

    <div v-else class="flex flex-col gap-3">
      <div v-for="s in list" :key="s.id" class="card bg-base-100 border border-base-300">
        <div class="card-body p-5 gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-primary font-semibold">{{ s.name }}</span>
            <span v-if="s.adopted" class="badge badge-secondary/20 text-secondary border-secondary/40">
              채택 · 보상 지급 ♡
            </span>
          </div>
          <div class="text-sm whitespace-pre-wrap break-words" v-html="linkify(s.body)"></div>
          <div class="text-xs text-base-content/60 flex items-center gap-3 flex-wrap">
            <button
              class="btn btn-xs rounded-full"
              :class="s.liked ? 'btn-error btn-outline no-animation cursor-default' : 'btn-ghost'"
              :disabled="s.liked"
              @click="like(s)"
            >
              ♥ {{ s.likes }}
            </button>
            <span>{{ fmtDateTime(s.created_at) }}</span>
            <span v-if="admin.isAdmin" class="ml-auto flex gap-1.5">
              <button class="btn btn-xs" @click="toggleAdopt(s)">{{ s.adopted ? '채택 취소' : '채택' }}</button>
              <button class="btn btn-xs btn-ghost text-error" @click="del(s.id)">삭제</button>
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
