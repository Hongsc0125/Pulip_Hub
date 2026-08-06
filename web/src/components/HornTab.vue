<script setup>
import { ref, computed } from 'vue';
import {
  HORN_CHARS,
  HORN_TEMPLATES,
  hornFilter,
  hornLen,
  genHornMessages,
} from '../horn.js';

const chars = Array.from(HORN_CHARS);

// 자동 생성 입력
const genLv = ref('8.5+');
const genCur = ref('');
const genMax = ref('');
const genMsgs = ref([]);

function generate() {
  genMsgs.value = genHornMessages({
    lv: genLv.value.trim() || '8.5+',
    cur: genCur.value.replace(/[^0-9]/g, ''),
    max: genMax.value.replace(/[^0-9]/g, ''),
  });
}

// 편집기
const msg = ref('');
const msgLen = computed(() => hornLen(msg.value));
const editor = ref(null);

function onInput() {
  const cleaned = hornFilter(msg.value);
  if (cleaned !== msg.value) msg.value = cleaned;
}
function loadTemplate(t) {
  msg.value = hornFilter(t);
}
function insertChar(ch) {
  const el = editor.value;
  if (!el) {
    msg.value = hornFilter(msg.value + ch);
    return;
  }
  const s = el.selectionStart;
  const e = el.selectionEnd;
  msg.value = hornFilter(msg.value.slice(0, s) + ch + msg.value.slice(e));
  requestAnimationFrame(() => {
    const pos = Math.min(s + ch.length, msg.value.length);
    el.focus();
    el.setSelectionRange(pos, pos);
  });
}
async function copy(text) {
  const t = text ?? msg.value;
  if (!t.trim()) return alert('메시지를 먼저 작성하세요.');
  try {
    await navigator.clipboard.writeText(t);
    alert('복사됐어요! 게임에 붙여넣으세요.');
  } catch {
    alert('복사에 실패했어요. 텍스트를 직접 선택해 복사해주세요.');
  }
}
function clearMsg() {
  msg.value = '';
}
function sendToEditor(m) {
  msg.value = hornFilter(m);
  editor.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
</script>

<template>
  <section>
    <h2 class="text-xl font-bold mb-1">뿔피리 메시지 만들기</h2>
    <p class="text-sm text-base-content/60 mb-4">
      길드원 모집용 뿔피리 메시지를 만들어보세요. 길드명·레벨·인원만 넣고 <b>자동 생성</b>을 누르면
      분위기 문구까지 알아서 채워 여러 디자인으로 만들어줘요. 다시 누르면 다른 문구로 새로 생성됩니다.
    </p>

    <!-- 자동 생성 -->
    <div class="card bg-base-100 border border-base-300 mb-4 max-w-lg">
      <div class="card-body gap-3 p-5">
        <span class="text-sm text-base-content/60">모집 정보 입력</span>
        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">레벨 조건</span>
          <input v-model="genLv" type="text" placeholder="8.5+" class="input input-bordered bg-base-200" />
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="form-control">
            <span class="label-text text-base-content/60 mb-1">현재 인원(선택)</span>
            <input v-model="genCur" type="text" inputmode="numeric" placeholder="30" class="input input-bordered bg-base-200" />
          </label>
          <label class="form-control">
            <span class="label-text text-base-content/60 mb-1">최대 인원(선택)</span>
            <input v-model="genMax" type="text" inputmode="numeric" placeholder="36" class="input input-bordered bg-base-200" />
          </label>
        </div>
        <button class="btn btn-primary self-start" @click="generate">자동 생성</button>
      </div>
    </div>

    <!-- 생성 결과 -->
    <div v-if="genMsgs.length" class="flex flex-col gap-3 mb-4 max-w-lg">
      <div v-for="(m, i) in genMsgs" :key="i" class="card bg-base-100 border border-base-300">
        <div class="card-body p-4 gap-2">
          <pre class="mono text-sm leading-relaxed whitespace-pre-wrap m-0">{{ m }}</pre>
          <div class="flex gap-2 items-center">
            <button class="btn btn-xs btn-primary" @click="copy(m)">복사</button>
            <button class="btn btn-xs" @click="sendToEditor(m)">편집으로 보내기</button>
            <span class="text-xs ml-auto" :class="hornLen(m) > 50 ? 'text-error' : 'text-base-content/60'">
              {{ hornLen(m) }}/50
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 직접 편집 -->
    <div class="card bg-base-100 border border-base-300 max-w-lg">
      <div class="card-body gap-3 p-5">
        <span class="text-sm text-base-content/60">
          직접 편집 &amp; 복사 — 한글·이모지·특수문자 자유롭게 쓸 수 있어요
        </span>

        <div>
          <span class="label-text text-base-content/60">템플릿 <span class="text-base-content/40">— 눌러서 불러오기</span></span>
          <div class="flex flex-wrap gap-2 mt-1.5">
            <button
              v-for="(t, i) in HORN_TEMPLATES"
              :key="i"
              class="mono text-[11px] leading-snug whitespace-pre text-left btn btn-sm btn-outline h-auto py-2 normal-case"
              @click="loadTemplate(t)"
            >{{ t }}</button>
          </div>
        </div>

        <label class="form-control">
          <span class="label-text text-base-content/60 mb-1">
            메시지 편집 <span class="text-base-content/40">({{ msgLen }}/50)</span>
          </span>
          <textarea
            ref="editor"
            v-model="msg"
            class="textarea textarea-bordered bg-base-200 mono min-h-32 leading-relaxed"
            placeholder="예)&#10;▶ 풀잎길드 모집 (30/36)&#10;▷ 8.5+ 친목"
            @input="onInput"
          ></textarea>
        </label>

        <div>
          <span class="label-text text-base-content/60">특수문자 팔레트 <span class="text-base-content/40">— 눌러서 삽입</span></span>
          <div class="flex flex-wrap gap-1 mt-1.5">
            <button
              v-for="(c, i) in chars"
              :key="i"
              class="btn btn-sm btn-square btn-outline w-8 h-8 min-h-0 text-sm p-0"
              @click="insertChar(c)"
            >{{ c }}</button>
          </div>
        </div>

        <div class="flex gap-2">
          <button class="btn btn-primary btn-sm" @click="copy()">복사하기</button>
          <button class="btn btn-sm" @click="clearMsg">비우기</button>
        </div>
      </div>
    </div>
  </section>
</template>
