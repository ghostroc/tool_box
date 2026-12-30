<template>
  <view :style="pageStyle" class="decrypto-page" :class="team">
    <view class="top-bar">
      <text class="back-btn" @click="goBack">← 其他</text>
      <text class="page-title">谍报风云</text>
      <button v-if="isOwn" class="library-btn" @click="openLibrary">词库</button><text v-else class="local-label">本地记录</text>
    </view>
    <scroll-view scroll-y class="content">
      <view class="main-content">
        <view class="team-picker">
          <button v-for="option in teamOptions" :key="option.id" class="team-btn" :class="{ selected: team === option.id }" :aria-pressed="team === option.id" @click="selectTeam(option.id)">
            <text class="team-dot" :class="option.id"></text>{{ option.name }}
          </button>
        </view>
        <view class="tabs">
          <button class="tab" :class="{ active: tab === 'code' }" :aria-pressed="tab === 'code'" @click="selectTab('code')">密码卡</button>
          <button class="tab" :class="{ active: tab === 'words' }" :aria-pressed="tab === 'words'" @click="selectTab('words')">词卡</button>
        </view>

        <view v-if="tab === 'code'" class="history-panel">
          <view class="panel-heading"><text class="panel-label">{{ teamName }}已用密码</text><text class="round-label">{{ current.history.length }} 条</text></view>
          <view v-if="current.history.length" class="history-list">
            <view v-for="(entry, entryIndex) in current.history" :key="entryIndex" class="history-chip"><text class="history-round">第 {{ entry.round }} 轮</text><text>{{ entry.code.join(' · ') }}</text></view>
          </view>
          <text v-else class="empty-history">{{ isOwn ? '抽取下一轮时，上一轮密码会记在这里。' : '对方公布密码后，可以手动记录。' }}</text>
        </view>

        <view v-if="tab === 'code' && isOwn" class="tool-panel">
          <view class="panel-heading"><text class="panel-label">我方 · 当前密码</text><text class="round-label">{{ current.code ? '第 ' + current.round + ' 轮' : '尚未抽取' }}</text></view>
          <view class="secret-card code-card">
            <view class="code-digits" :class="{ concealed: !codeVisible }">
              <text v-for="(digit, index) in (codeVisible ? current.code : ['·', '·', '·'])" :key="index" class="code-digit">{{ digit }}</text>
            </view>
            <text class="secret-caption">{{ !current.code ? '先抽取一张密码卡' : codeVisible ? '仅供本轮出题人查看' : '密码已遮住' }}</text>
          </view>
          <button class="primary-btn" :disabled="!current.code" @click="toggleCode">{{ codeVisible ? '隐藏密码' : '我是出题人 · 查看密码' }}</button>
          <button class="secondary-btn" @click="nextCode">{{ current.code ? '抽取下一轮密码' : '抽取密码' }}</button>
          <text class="hint">当前密码不会提前出现在历史中；下一轮可能再次抽到相同密码。</text>
        </view>

        <view v-else-if="tab === 'code'" class="tool-panel">
          <text class="panel-label">记录对方使用过的密码</text>
          <view class="record-code-row">
            <input v-model="opponentCodeDraft" class="record-code-input" :maxlength="16" placeholder="例如 1-2-3" aria-label="对方已用密码" @confirm="recordOpponentCode" />
            <button class="record-btn" @click="recordOpponentCode">添加记录</button>
          </view>
          <text v-if="recordError" class="library-error" role="status">{{ recordError }}</text>
          <text class="hint">按公布顺序逐条记录。相同密码可以再次添加。</text>
          <button class="secondary-btn" @click="requestClearOpponent">清空对方记录</button>
          <text v-if="wordNotice" class="word-notice" role="status">{{ wordNotice }}</text>
        </view>

        <view v-else class="tool-panel">
          <view class="panel-heading"><text class="panel-label">{{ teamName }} · {{ isOwn ? '关键词与提示词' : '提示词记录' }}</text><text class="round-label">输入自动保存</text></view>
          <view class="word-list">
            <view v-for="index in 4" :key="index" class="word-card">
              <view class="word-heading"><text class="word-number">{{ index }}</text><text v-if="isOwn" class="word-text" :class="{ concealed: !wordsVisible }">{{ wordsVisible ? current.words[index - 1] : '••••' }}</text><text v-else class="opponent-word-label">{{ index }} 号线索</text></view>
              <textarea v-if="!isOwn || wordsVisible" :value="current.notes[index - 1]" class="hint-input" :maxlength="1000" :aria-label="teamName + index + '号提示词记录'" placeholder="记录说过的提示词，可用逗号或换行分隔" @input="noteInput(index - 1, $event)" />
              <text v-else class="note-concealed">查看词卡后可记录提示词</text>
            </view>
          </view>
          <template v-if="isOwn">
            <text v-if="current.words.length" class="word-source">{{ current.wordSource }}</text>
            <button class="primary-btn" :disabled="!current.words.length" @click="toggleWords">{{ wordsVisible ? '隐藏词卡与记录' : '仅我方查看词卡与记录' }}</button>
            <button class="secondary-btn" @click="newGame">{{ current.words.length ? '开始新局 · 更换词卡' : '生成四个词' }}</button>
            <text class="hint">四个词整局固定；抽取下一轮密码会保留提示词记录。</text>
          </template>
          <template v-else><button class="secondary-btn" @click="requestClearOpponent">清空对方记录</button><text class="hint">按对方公布的数字归类线索；可随时修改、补充。</text></template>
          <text v-if="wordNotice" class="word-notice" role="status">{{ wordNotice }}</text>
        </view>
      </view>
    </scroll-view>

    <view v-if="pendingNewTeam" class="confirm-backdrop" @click="cancelNewGame">
      <view class="confirm-panel" role="dialog" aria-modal="true" aria-label="开始新局确认" @click.stop @keydown.esc="cancelNewGame">
        <text class="confirm-title">{{ isOwn ? '开始新局？' : '清空对方记录？' }}</text>
        <text class="confirm-copy">{{ isOwn ? '将重新生成我方四个词，并清空双方的密码和提示词记录。' : '将清空对方所有提示词和已用密码记录。我方词卡与记录保留。' }}</text>
        <button class="primary-btn" @click="confirmNewGame">{{ isOwn ? '确认更换 · 开始新局' : '确认清空' }}</button>
        <button class="secondary-btn" @click="cancelNewGame">取消 · 保留本局</button>
      </view>
    </view>

    <view v-if="libraryOpen" class="modal-backdrop" @click="closeLibrary">
      <view class="library-panel" @click.stop>
        <view class="panel-heading"><text class="library-title">词库</text><button class="library-btn" @click="closeLibrary">关闭</button></view>
        <scroll-view scroll-y class="library-scroll">
          <text class="library-description">内置 {{ builtinCount }} 个词：{{ publisherCount }} 个已核实词卡与官方公开译词，另有 {{ curatedCount }} 个项目精选补充词。英文词卡由项目译为中文。</text>
          <text class="library-description">精选词例如：饺子、火锅、春节、故宫、高铁、孙悟空、广场舞。未收录原版或五周年版完整词库。</text>
          <view class="library-modes">
            <button class="mode-btn" :class="{ selected: libraryMode === 'builtin' }" @click="setLibraryMode('builtin')">内置词库</button>
            <button class="mode-btn" :class="{ selected: libraryMode === 'custom' }" :disabled="customWords.length < 8" @click="setLibraryMode('custom')">自定义 {{ customWords.length ? '(' + customWords.length + ')' : '' }}</button>
          </view>
          <view class="curated-option">
            <view class="panel-heading"><text class="import-title">加入官方之外的词</text><button class="curated-toggle" :class="{ selected: includeCurated }" :aria-pressed="includeCurated" @click="toggleCurated">{{ includeCurated ? '已开启' : '已关闭' }}</button></view>
            <text class="library-description">{{ includeCurated ? '已核实词卡与公开译词 + 精选补充词' : '仅已核实词卡与官方公开译词' }} · {{ activeBuiltinWords.length }} 个词</text>
            <text class="hint">{{ libraryMode === 'custom' ? '当前使用自定义词库，此开关仅影响内置词库。' : '下次生成词卡时生效，本局词卡与记录保持不变。' }}</text>
          </view>
          <text class="import-title">导入自己的词卡</text>
          <text class="library-description">可录入手头原版或新版词卡。每行一个词，也可用逗号分隔；至少 8 个不同词，每词不超过 24 字。</text>
          <input v-model="libraryNameDraft" class="library-name-input" maxlength="24" placeholder="词库名称，例如：五周年版" aria-label="词库名称" />
          <textarea v-model="libraryDraft" class="library-input" :maxlength="26000" placeholder="在这里粘贴词语，每行一个" aria-label="词库词语" />
          <text v-if="libraryError" class="library-error">{{ libraryError }}</text>
          <button class="primary-btn" @click="saveLibrary">保存并使用自定义词库</button>
          <text class="hint">词库只保存在这部手机。修改词库会在下次生成词卡时生效，本局词卡不会改变。</text>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script setup>
// #ifdef H5
import { ScrollView } from '@dcloudio/uni-h5';
// #endif
import { computed, ref, onMounted, onUnmounted } from 'vue';
import { onHide, onUnload } from '@dcloudio/uni-app';
import { getPageStyle } from '@/utils/page-layout.js';
import { load, save } from '@/utils/storage.js';
import { BUILTIN_WORDS, PUBLISHER_WORDS, CURATED_WORDS } from '@/utils/decrypto-words.js';
import { drawCode, drawWords, parseWordLibrary, restoreTeam, validWords, parseRecordedCode } from '@/utils/decrypto.js';

const pageStyle = getPageStyle();
// 保留旧存档的 red/blue 标识，界面分别对应我方/对方。
const teamOptions = [{ id: 'red', name: '我方' }, { id: 'blue', name: '对方' }];
const saved = load('decrypto', {});
const team = ref(saved?.team === 'blue' ? 'blue' : 'red');
const teams = ref({ red: restoreTeam(saved?.teams?.red), blue: restoreTeam(saved?.teams?.blue) });
if (saved?.version !== 2 && teams.value.blue.code) {
  teams.value.blue.history.push({ round: teams.value.blue.round, code: teams.value.blue.code.slice() });
}
teams.value.blue.code = null;
teams.value.blue.round = 0;
const current = computed(() => teams.value[team.value]);
const teamName = computed(() => team.value === 'red' ? '我方' : '对方');
const isOwn = computed(() => team.value === 'red');
const opponentCodeDraft = ref('');
const recordError = ref('');
const tab = ref('code');
const codeVisible = ref(false);
const wordsVisible = ref(false);
const libraryOpen = ref(false);
const pendingNewTeam = ref(null);
const wordNotice = ref('');
const savedLibrary = load('decrypto_library', {});
const customWords = ref(validWords(savedLibrary?.words) ? savedLibrary.words : []);
const customName = ref(typeof savedLibrary?.name === 'string' ? savedLibrary.name.slice(0, 24) : '自定义词库');
const libraryMode = ref(savedLibrary?.mode === 'custom' && customWords.value.length >= 8 ? 'custom' : 'builtin');
const includeCurated = ref(typeof savedLibrary?.includeCurated === 'boolean' ? savedLibrary.includeCurated : PUBLISHER_WORDS.length < 300);
const activeBuiltinWords = computed(() => includeCurated.value ? BUILTIN_WORDS : PUBLISHER_WORDS);
const libraryDraft = ref('');
const libraryNameDraft = ref('');
const libraryError = ref('');
const builtinCount = BUILTIN_WORDS.length;
const publisherCount = PUBLISHER_WORDS.length;
const curatedCount = CURATED_WORDS.length;

function persistGame() { save('decrypto', { version: 2, team: team.value, teams: teams.value }); }
function hideSecrets() { codeVisible.value = false; wordsVisible.value = false; cancelNewGame(); }
function selectTeam(value) {
  if (!teamOptions.some(option => option.id === value)) return;
  hideSecrets();
  team.value = value;
  wordNotice.value = '';
  recordError.value = '';
  persistGame();
}
function selectTab(value) { hideSecrets(); tab.value = value; }
function toggleCode() { if (current.value.code) codeVisible.value = !codeVisible.value; }
function toggleWords() { if (current.value.words.length) wordsVisible.value = !wordsVisible.value; }
function nextCode() {
  if (!isOwn.value) return;
  hideSecrets();
  if (current.value.code) current.value.history.push({ round: current.value.round, code: current.value.code.slice() });
  current.value.code = drawCode();
  current.value.round++;
  persistGame();
}
function newGame() {
  if (!isOwn.value) return;
  hideSecrets();
  wordNotice.value = '';
  if (current.value.words.length) { pendingNewTeam.value = team.value; return; }
  generateWords(team.value, false);
}
function cancelNewGame() { pendingNewTeam.value = null; }
function confirmNewGame() {
  const target = pendingNewTeam.value;
  cancelNewGame();
  if (!target || team.value !== target) return;
  if (target === 'blue') {
    clearOpponentRecords();
    persistGame(); wordNotice.value = '对方记录已清空。';
  } else generateWords(target, true);
}
function clearOpponentRecords() {
  teams.value.blue = restoreTeam(null);
  opponentCodeDraft.value = '';
  recordError.value = '';
}
function generateWords(target, replacing) {
  if (target !== 'red' || team.value !== target) return;
  const pool = libraryMode.value === 'custom' ? customWords.value : activeBuiltinWords.value;
  try {
    teams.value.red = { ...restoreTeam(replacing ? null : current.value),
      words: drawWords(pool, replacing ? [] : teams.value.blue.words),
      wordSource: libraryMode.value === 'custom' ? customName.value : includeCurated.value ? '内置词库 · 已核实词卡、公开译词与精选补充' : '已核实词卡与官方公开译词' };
    if (replacing) clearOpponentRecords();
    persistGame();
    wordNotice.value = replacing ? '词卡已更换，双方密码与提示词已清空。' : '四个词已生成，点击上方按钮查看。';
  } catch (error) { wordNotice.value = error.message; }
}
function updateNote(index, value) {
  if (!Number.isInteger(index) || index < 0 || index > 3 || typeof value !== 'string') return;
  current.value.notes[index] = value.slice(0, 1000);
  persistGame();
}
function noteInput(index, event) { updateNote(index, event.detail?.value ?? event.target?.value); }
function recordOpponentCode() {
  if (isOwn.value) return;
  const code = parseRecordedCode(opponentCodeDraft.value);
  if (!code) { recordError.value = '请输入 1～4 中三个不同的数字，例如 1-2-3。'; return; }
  const history = current.value.history;
  history.push({ round: (history[history.length - 1]?.round || 0) + 1, code });
  opponentCodeDraft.value = ''; recordError.value = ''; persistGame();
}
function requestClearOpponent() {
  if (isOwn.value) return;
  hideSecrets(); pendingNewTeam.value = 'blue';
}
function persistLibrary() {
  save('decrypto_library', { mode: libraryMode.value, words: customWords.value, name: customName.value, includeCurated: includeCurated.value });
}
function toggleCurated() { includeCurated.value = !includeCurated.value; persistLibrary(); }
function openLibrary() {
  hideSecrets();
  libraryDraft.value = customWords.value.join('\n');
  libraryNameDraft.value = customName.value;
  libraryError.value = '';
  libraryOpen.value = true;
}
function closeLibrary() { libraryOpen.value = false; }
function setLibraryMode(value) {
  if (value === 'custom' && customWords.value.length < 8) return;
  libraryMode.value = value;
  persistLibrary();
}
function saveLibrary() {
  const words = parseWordLibrary(libraryDraft.value);
  if (!validWords(words)) {
    libraryError.value = '请输入 8～1000 个不同词语，每个词不超过 24 字。';
    return;
  }
  customWords.value = words;
  customName.value = libraryNameDraft.value.trim() || '自定义词库';
  libraryMode.value = 'custom';
  persistLibrary();
  libraryError.value = '';
  libraryOpen.value = false;
  uni.showToast({ title: '已保存，下局生效', icon: 'none' });
}
function goBack() { hideSecrets(); uni.navigateBack(); }
onHide(hideSecrets);
onUnload(hideSecrets);
// H5 also hides secrets when switching browser tabs or backgrounding the browser.
function onVisibilityChange() {
  // #ifdef H5
  if (document.hidden) hideSecrets();
  // #endif
}
onMounted(() => {
  // #ifdef H5
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('blur', hideSecrets);
  // #endif
});
onUnmounted(() => {
  hideSecrets();
  // #ifdef H5
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.removeEventListener('blur', hideSecrets);
  // #endif
});
</script>

<style scoped>
.decrypto-page { height: 100%; box-sizing: border-box; padding: 16px; background: var(--color-bg); display: flex; flex-direction: column; overflow: hidden; --team-color: #d78c80; }
.decrypto-page.blue { --team-color: #8bafcb; }
.top-bar { display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; margin-bottom: 20px; gap: 12px; }
.back-btn { font-size: 12px; color: var(--color-text-dim); padding: 8px 0; }
.page-title { font-size: 13px; color: var(--color-accent); letter-spacing: 1px; }
button { box-sizing: border-box; margin: 0; padding: 0; border: 0; cursor: pointer; }
button::after { border: 0; }
button:active { opacity: .75; }
button[disabled] { opacity: .35; }
.library-btn { padding: 8px 0 8px 12px; font-size: 12px; line-height: 1.5; color: var(--color-text-dim); background: transparent; border: 0; }
.content { display: block; flex: 1; height: 0; min-height: 0; overflow-y: auto; }
.main-content { max-width: 560px; margin: 0 auto; padding-bottom: 12px; }
.team-picker { display: flex; padding: 4px; gap: 4px; border: 1px solid var(--color-border); border-radius: 12px; }
.team-btn { display: flex; align-items: center; justify-content: center; gap: 8px; flex: 1; line-height: 42px; font-size: 14px; border-radius: 8px; background: transparent; color: var(--color-text-dim); }
.team-btn.selected { background: rgba(255,255,255,.07); color: var(--color-text); }
.team-dot { width: 7px; height: 7px; border-radius: 50%; background: #d78c80; }
.team-dot.blue { background: #8bafcb; }
.tabs { display: flex; border-bottom: 1px solid var(--color-border); margin: 20px 0 26px; gap: 24px; }
.tab { padding: 0 2px 12px; line-height: 24px; font-size: 16px; background: transparent; color: var(--color-text-dim); border-bottom: 2px solid transparent; border-radius: 0; }
.tab.active { color: var(--color-accent-light); border-bottom-color: var(--color-accent); }
.panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
.panel-label { font-size: 13px; color: var(--team-color); }
.round-label { font-size: 11px; color: var(--color-text-dim); }
.secret-card { border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-surface); }
.code-card { padding: 36px 16px 24px; margin-bottom: 22px; }
.code-digits { display: flex; gap: 8px; justify-content: center; }
.code-digit { display: block; flex: 1; max-width: 100px; font-size: 76px; text-align: center; font-weight: 600; line-height: 1.25; color: var(--color-accent-light); font-variant-numeric: tabular-nums; }
.concealed, .concealed .code-digit { color: var(--color-text-muted); letter-spacing: 4px; }
.secret-caption { display: block; font-size: 12px; margin-top: 22px; color: var(--color-text-dim); text-align: center; }
.primary-btn, .secondary-btn { width: 100%; min-height: 48px; line-height: 1.5; padding: 13px 12px; font-size: 14px; font-weight: 500; border-radius: 10px; touch-action: manipulation; }
.primary-btn { background: var(--color-accent); color: #2d1f0a; }
.secondary-btn { margin-top: 12px; border: 1px solid var(--color-border); color: var(--color-text); background: transparent; }
.hint { display: block; font-size: 11px; line-height: 1.8; color: var(--color-text-dim); margin-top: 18px; }
.word-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.word-card { display: flex; align-items: center; gap: 12px; min-height: 104px; padding: 12px; box-sizing: border-box; border: 1px solid var(--color-border); border-radius: 12px; background: var(--color-surface); }
.word-number { color: var(--team-color); font-size: 21px; font-weight: 600; width: 22px; flex-shrink: 0; }
.word-text { font-size: 22px; line-height: 1.4; font-weight: 500; color: var(--color-accent-light); overflow-wrap: anywhere; word-break: break-word; min-width: 0; }
.word-text.concealed { color: var(--color-text-muted); }
.word-source { display: block; color: var(--color-text-dim); font-size: 10px; margin: 0 0 18px; }
.modal-backdrop { position: fixed; inset: 0; z-index: 100; display: flex; align-items: flex-end; justify-content: center; background: rgba(0,0,0,.8); padding: 16px; padding-bottom: calc(16px + env(safe-area-inset-bottom)); box-sizing: border-box; }
.library-panel { box-sizing: border-box; width: 100%; max-width: 560px; max-height: 80vh; border: 1px solid var(--color-border); border-radius: 18px; padding: 20px; background: #1b1917; display: flex; flex-direction: column; }
.library-title { font-size: 18px; color: var(--color-accent-light); }
.library-scroll { display: block; min-height: 0; overflow-y: auto; flex: 1; }
.library-description { display: block; font-size: 12px; line-height: 1.8; color: var(--color-text-dim); }
.library-modes { display: flex; gap: 8px; margin: 18px 0 26px; }
.mode-btn { flex: 1; background: transparent; border: 1px solid var(--color-border); border-radius: 8px; color: var(--color-text-dim); line-height: 42px; font-size: 13px; }
.mode-btn.selected { border-color: var(--color-accent); color: var(--color-accent-light); }
.import-title { display: block; font-size: 15px; margin-bottom: 10px; }
.library-name-input, .library-input { display: block; box-sizing: border-box; width: 100%; border: 1px solid var(--color-border); border-radius: 8px; background: #121212; color: var(--color-text); font-size: 13px; padding: 12px; margin-top: 14px; }
.library-name-input { height: 44px; }
.library-input { height: 150px; margin-bottom: 16px; line-height: 1.8; }
.library-error { display: block; font-size: 12px; line-height: 1.6; color: #d78c80; margin-bottom: 12px; }
.word-notice { display: block; color: var(--color-accent-light); font-size: 12px; line-height: 1.8; margin-top: 14px; }
.confirm-backdrop { position: fixed; inset: 0; z-index: 110; display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; background: rgba(0,0,0,.78); }
.confirm-panel { width: 100%; max-width: 360px; box-sizing: border-box; padding: 24px; border: 1px solid var(--color-border); border-radius: 16px; background: #1b1917; }
.confirm-title { display: block; font-size: 21px; font-weight: 600; color: var(--color-accent-light); }
.confirm-copy { display: block; font-size: 13px; line-height: 1.9; margin: 16px 0 24px; color: var(--color-text-dim); }
.local-label { font-size: 12px; color: var(--color-text-dim); }
.history-panel { border: 1px solid var(--color-border); border-radius: 12px; padding: 16px; margin-bottom: 24px; background: var(--color-surface); }
.history-panel .panel-heading { margin-bottom: 10px; }
.history-list { display: flex; flex-wrap: wrap; gap: 8px; }
.history-chip { padding: 8px 10px; background: #28241e; border-radius: 8px; color: var(--color-accent-light); font-size: 14px; font-variant-numeric: tabular-nums; }
.history-round { font-size: 10px; color: var(--color-text-dim); display: block; margin-bottom: 4px; }
.empty-history { font-size: 12px; line-height: 1.8; color: var(--color-text-dim); }
.word-heading { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; flex: 0 0 36%; min-width: 0; }
.word-heading .word-number { font-size: 14px; }
.hint-input { display: block; flex: 1; min-width: 0; box-sizing: border-box; width: 0; height: 80px; padding: 10px; border: 1px solid var(--color-border); border-radius: 8px; background: #121212; color: var(--color-text); font-size: 12px; line-height: 1.8; }
.note-concealed { flex: 1; min-width: 0; line-height: 1.8; }
.opponent-word-label, .note-concealed { color: var(--color-text-dim); font-size: 12px; }
.record-code-row { display: flex; align-items: center; gap: 10px; margin-top: 16px; }
.record-code-input { box-sizing: border-box; flex: 1; min-width: 0; height: 48px; padding: 12px; border: 1px solid var(--color-border); border-radius: 8px; background: #121212; color: var(--color-text); font-size: 16px; }
.record-btn { flex-shrink: 0; padding: 14px; border-radius: 8px; background: var(--color-accent); color: #2d1f0a; font-size: 12px; }
.curated-option { padding: 16px; border: 1px solid var(--color-border); border-radius: 12px; margin-bottom: 24px; }
.curated-option .panel-heading { margin-bottom: 10px; }
.curated-option .import-title { margin-bottom: 0; font-size: 14px; }
.curated-option .hint { margin-top: 8px; }
.curated-toggle { min-width: 64px; min-height: 40px; padding: 8px 12px; border: 1px solid var(--color-border); border-radius: 20px; color: var(--color-text-dim); background: #121212; font-size: 12px; }
.curated-toggle.selected { background: #443626; border-color: var(--color-accent); color: var(--color-accent-light); }
</style>
