<script setup>
import { ref, onMounted } from 'vue';
import { api, admin } from '../api.js';
import { fmtDate, linkify } from '../utils.js';

const zoomSrc = ref(''); // 이미지 확대 보기

const list = ref([]);
const loading = ref(true);
const err = ref('');

const body = ref('');
const imgData = ref('');
const fileInput = ref(null);
const saving = ref(false);

async function reload() {
  loading.value = true;
  err.value = '';
  try {
    list.value = await api.get('/api/info');
  } catch (e) {
    err.value = e.message;
  } finally {
    loading.value = false;
  }
}
onMounted(reload);

function onFile(ev) {
  const f = ev.target.files[0];
  if (!f) {
    imgData.value = '';
    return;
  }
  if (f.size > 2 * 1024 * 1024) {
    alert('이미지는 2MB 이하로 올려주세요.');
    ev.target.value = '';
    return;
  }
  const r = new FileReader();
  r.onload = (e) => (imgData.value = e.target.result);
  r.readAsDataURL(f);
}

async function add() {
  if (!body.value.trim() && !imgData.value) return alert('텍스트나 사진 중 하나는 입력하세요.');
  saving.value = true;
  try {
    await api.post('/api/info', { body: body.value, img: imgData.value });
    body.value = '';
    imgData.value = '';
    if (fileInput.value) fileInput.value.value = '';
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
    await api.del(`/api/info/${id}`);
    await reload();
  } catch (e) {
    alert(e.message);
  }
}
</script>

<template>
  <section>
    <h2 class="text-xl font-bold mb-1">정보 모음 (카톡 아카이브)</h2>
    <p class="text-sm text-base-content/60 mb-4">
      길드원과 나누고싶은 유용한 게임 정보를 올려주세요! 누구나 자유롭게 올릴 수 있어요.
    </p>

    <div class="card bg-base-100 border border-base-300 mb-6">
      <div class="card-body gap-3 p-5">
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">내용 (텍스트)</span>
          <textarea v-model="body" placeholder="카톡에서 모은 정보를 붙여넣으세요" class="textarea textarea-bordered bg-base-200 min-h-28"></textarea>
        </label>
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">사진 (선택)</span>
          <input ref="fileInput" type="file" accept="image/*" class="file-input file-input-bordered bg-base-200" @change="onFile" />
        </label>
        <img v-if="imgData" :src="imgData" class="preview-img mt-1" />
        <button class="btn btn-primary self-start" :disabled="saving" @click="add">정보 등록</button>
      </div>
    </div>

    <div v-if="loading" class="text-center text-base-content/60 py-10">불러오는 중…</div>
    <div v-else-if="err" class="alert alert-error text-sm">{{ err }}</div>
    <div v-else-if="!list.length" class="text-center text-base-content/60 py-10">등록된 정보가 없습니다.</div>

    <div v-else class="flex flex-col gap-3">
      <div v-for="n in list" :key="n.id" class="card bg-base-100 border border-base-300">
        <div class="card-body p-5 gap-2">
          <div v-if="n.body" class="text-sm whitespace-pre-wrap break-words" v-html="linkify(n.body)"></div>
          <img
            v-if="n.img"
            :src="n.img"
            class="preview-img cursor-zoom-in max-h-80 object-contain self-start"
            title="클릭하면 크게 보기"
            @click="zoomSrc = n.img"
          />
          <div class="text-xs text-base-content/60 flex items-center">
            {{ fmtDate(n.date) }}
            <button v-if="admin.isAdmin" class="btn btn-xs btn-ghost text-error ml-auto" @click="del(n.id)">삭제</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 이미지 확대 보기 (라이트박스) -->
    <div
      v-if="zoomSrc"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 cursor-zoom-out"
      @click="zoomSrc = ''"
    >
      <img :src="zoomSrc" class="max-w-full max-h-full object-contain rounded-lg shadow-2xl" @click.stop />
      <button
        class="btn btn-sm btn-circle absolute top-4 right-4 bg-base-100/80"
        @click="zoomSrc = ''"
      >✕</button>
    </div>
  </section>
</template>
