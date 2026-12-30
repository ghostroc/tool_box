const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('./harness.cjs');

test('password draws cover all 24 ordered codes and allow a repeated code next round', async () => {
  const h = harness();
  const { drawCode } = h.load('utils/decrypto.js');
  const codes = new Set();
  for (let i = 0; i < 24; i++) {
    const code = Array.from(drawCode(() => (i + 0.5) / 24));
    assert.equal(code.length, 3);
    assert.equal(new Set(code).size, 3);
    assert.ok(code.every(n => n >= 1 && n <= 4));
    codes.add(code.join(''));
  }
  assert.equal(codes.size, 24);
  assert.deepEqual(Array.from(drawCode(() => 0)), [1, 2, 3]);
  assert.deepEqual(Array.from(drawCode(() => 0)), [1, 2, 3]);
  await h.close();
});

test('word draws remove duplicates and exclude the other team without changing the library', async () => {
  const h = harness();
  const { drawWords, parseWordLibrary } = h.load('utils/decrypto.js');
  const pool = Array.from(parseWordLibrary('苹果\n香蕉，苹果、森林; 星空；海洋\n月亮\n火车\n城堡\n雪山'));
  const before = pool.slice();
  const words = Array.from(drawWords(pool, ['苹果', '森林', '月亮', '火车'], () => 0));
  assert.equal(words.length, 4);
  assert.equal(new Set(words).size, 4);
  assert.ok(words.every(word => !['苹果', '森林', '月亮', '火车'].includes(word)));
  assert.deepEqual(pool, before);
  assert.throws(() => drawWords(['苹果', '苹果', '香蕉']), /词/);
  await h.close();
});

test('team passwords survive reopening and secrets hide on switching tab, team and backgrounding', async () => {
  const h = harness();
  const { state: s } = h.component('pages/decrypto/index.vue');
  s.newGame();
  s.nextCode();
  assert.equal(s.codeVisible.value, false);
  s.toggleCode();
  assert.equal(s.codeVisible.value, true);
  const redCode = Array.from(s.current.value.code);
  s.selectTeam('blue');
  assert.equal(s.codeVisible.value, false);
  assert.equal(s.current.value.code, null);
  s.nextCode();
  assert.equal(s.current.value.code, null);
  s.selectTeam('red');
  assert.deepEqual(Array.from(s.current.value.code), redCode);
  s.toggleCode();
  s.selectTab('words');
  assert.equal(s.codeVisible.value, false);
  s.toggleWords();
  assert.equal(s.wordsVisible.value, true);
  await h.lifecycle('hide');
  assert.equal(s.wordsVisible.value, false);
  const saved = h.read('decrypto');
  await h.close();
  const reopened = harness({ decrypto: saved });
  const { state: restored } = reopened.component('pages/decrypto/index.vue');
  assert.deepEqual(Array.from(restored.current.value.code), redCode);
  assert.equal(restored.wordsVisible.value, false);
  assert.equal(restored.codeVisible.value, false);
  await reopened.close();
});

test('new rounds never replace fixed words and a new game requires confirmation', async () => {
  const h = harness();
  h.uni.showModal = () => {};
  const { state: s } = h.component('pages/decrypto/index.vue');
  s.newGame();
  const words = Array.from(s.current.value.words);
  s.nextCode();
  s.nextCode();
  assert.deepEqual(Array.from(s.current.value.words), words);
  assert.equal(s.current.value.round, 2);
  s.newGame();
  assert.equal(s.pendingNewTeam?.value, 'red');
  assert.equal(s.current.value.round, 2);
  s.cancelNewGame();
  assert.deepEqual(Array.from(s.current.value.words), words);
  assert.equal(s.current.value.round, 2);
  assert.equal(s.pendingNewTeam.value, null);
  s.newGame();
  s.confirmNewGame();
  assert.equal(s.pendingNewTeam.value, null);
  assert.equal(s.current.value.code, null);
  assert.equal(s.current.value.round, 0);
  assert.ok(s.wordNotice.value);
  assert.deepEqual(h.read('decrypto').teams.red.words, Array.from(s.current.value.words));
  s.selectTeam('blue');
  s.newGame();
  assert.equal(s.current.value.words.length, 0);
  await h.close();
});

test('a stale new-game confirmation cannot replace another team or survive backgrounding', async () => {
  const h = harness(), { state: s } = h.component('pages/decrypto/index.vue');
  h.uni.showModal = () => {};
  s.newGame(); s.nextCode();
  const red = JSON.stringify(s.teams.value.red);
  s.selectTeam('blue'); s.newGame();
  const blue = JSON.stringify(s.teams.value.blue);
  s.selectTeam('red'); s.newGame();
  assert.equal(s.pendingNewTeam?.value, 'red');
  s.selectTeam('blue'); s.confirmNewGame();
  assert.equal(JSON.stringify(s.teams.value.red), red);
  assert.equal(JSON.stringify(s.teams.value.blue), blue);
  s.newGame(); await h.lifecycle('hide');
  assert.equal(s.pendingNewTeam.value, null);
  s.confirmNewGame(); assert.equal(JSON.stringify(s.teams.value.blue), blue);
  await h.close();
});

test('generating the first four words preserves an already drawn password', async () => {
  const h = harness();
  const { state: s } = h.component('pages/decrypto/index.vue');
  s.nextCode();
  const code = Array.from(s.current.value.code);
  s.newGame();
  assert.deepEqual(Array.from(s.current.value.code || []), code);
  assert.equal(s.current.value.round, 1);
  await h.close();
});

test('importing a local library leaves the active game intact and rejects a small library', async () => {
  const h = harness();
  const { state: s } = h.component('pages/decrypto/index.vue');
  s.newGame();
  const words = Array.from(s.current.value.words);
  s.libraryDraft.value = '苹果\n苹果\n香蕉';
  s.saveLibrary();
  assert.equal(s.customWords.value.length, 0);
  assert.ok(s.libraryError.value);
  s.libraryDraft.value = '甲\n乙\n丙\n丁\n戊\n己\n庚\n辛';
  s.saveLibrary();
  assert.equal(s.customWords.value.length, 8);
  assert.deepEqual(Array.from(s.current.value.words), words);
  assert.equal(h.read('decrypto_library').words.length, 8);
  await h.close();
});

test('corrupt saved games recover to a hidden, usable state', async () => {
  for (const decrypto of [null, 'invalid', { team: 'wrong', teams: { red: { code: [1, 1, 4], words: ['重复', '重复'] } } }]) {
    const h = harness({ decrypto, decrypto_library: { words: ['重复', '重复'] } });
    const { state: s } = h.component('pages/decrypto/index.vue');
    assert.equal(s.codeVisible.value, false);
    assert.equal(s.wordsVisible.value, false);
    s.nextCode();
    assert.equal(new Set(s.current.value.code).size, 3);
    s.newGame();
    assert.equal(new Set(s.current.value.words).size, 4);
    await h.close();
  }
});


test('own completed codes appear in history while the current code stays separate, including repeats', async () => {
  const h = harness(), {state:s} = h.component('pages/decrypto/index.vue');
  s.newGame(); s.nextCode();
  const first = Array.from(s.current.value.code);
  assert.deepEqual(JSON.parse(JSON.stringify(s.current.value.history)), []);
  s.nextCode();
  assert.deepEqual(JSON.parse(JSON.stringify(s.current.value.history)), [{round:1,code:first}]);
  s.current.value.code = first.slice(); s.nextCode();
  assert.equal(s.current.value.history.length, 2);
  assert.deepEqual(Array.from(s.current.value.history[1].code), first);
  assert.equal(s.codeVisible.value, false);
  await h.close();
});

test('hint notes save independently for both sides and restore on reopening', async () => {
  const h = harness(), {state:s} = h.component('pages/decrypto/index.vue');
  s.newGame(); s.updateNote(0, '苹果、果园');
  s.selectTeam('blue'); s.updateNote(0, '星空、夜晚'); s.updateNote(3, '蒸汽');
  const saved = h.read('decrypto'); await h.close();
  const reopened = harness({decrypto:saved}), {state:r} = reopened.component('pages/decrypto/index.vue');
  assert.equal(r.current.value.notes[0], '星空、夜晚');
  assert.equal(r.current.value.notes[3], '蒸汽');
  r.selectTeam('red'); assert.equal(r.current.value.notes[0], '苹果、果园');
  await reopened.close();
});

test('opponent only accepts manually recorded valid codes and never generates cards', async () => {
  const h = harness(), {state:s} = h.component('pages/decrypto/index.vue');
  s.selectTeam('blue'); s.newGame(); s.nextCode();
  assert.equal(s.current.value.code, null); assert.equal(s.current.value.words.length, 0);
  for (const input of ['111','125','1234','abc','']) {
    s.opponentCodeDraft.value = input; s.recordOpponentCode();
    assert.ok(s.recordError.value); assert.equal(s.current.value.history.length, 0);
  }
  for (const input of ['123','1-2-3']) { s.opponentCodeDraft.value = input; s.recordOpponentCode(); }
  assert.deepEqual(JSON.parse(JSON.stringify(s.current.value.history)), [{round:1,code:[1,2,3]},{round:2,code:[1,2,3]}]);
  assert.equal(s.opponentCodeDraft.value, ''); assert.equal(s.recordError.value, '');
  assert.equal(h.read('decrypto').teams.blue.history.length, 2);
  await h.close();
});

test('confirmed new game clears both sides, standalone opponent reset only clears the opponent', async () => {
  const h = harness(), {state:s} = h.component('pages/decrypto/index.vue');
  s.newGame(); s.nextCode(); s.nextCode(); s.updateNote(0, '我方记录');
  s.selectTeam('blue'); s.updateNote(1, '对方记录'); s.opponentCodeDraft.value='234'; s.recordOpponentCode();
  s.opponentCodeDraft.value='12';
  const opponent = JSON.stringify(s.current.value);
  s.selectTeam('red'); s.newGame(); s.cancelNewGame();
  assert.equal(s.current.value.history.length,1);
  assert.equal(JSON.stringify(s.teams.value.blue), opponent);
  assert.equal(s.opponentCodeDraft.value,'12');
  s.newGame(); s.confirmNewGame();
  assert.equal(s.current.value.history.length, 0); assert.equal(s.current.value.notes.join(''), '');
  assert.equal(s.teams.value.blue.history.length,0);
  assert.equal(s.teams.value.blue.notes.join(''),'');
  assert.equal(s.opponentCodeDraft.value,'');
  assert.equal(h.read('decrypto').teams.blue.history.length,0);
  assert.equal(h.read('decrypto').teams.blue.notes.join(''),'');
  const own = JSON.stringify(s.current.value);
  s.selectTeam('blue'); s.updateNote(2,'下一局'); s.opponentCodeDraft.value='234'; s.recordOpponentCode();
  s.requestClearOpponent(); s.cancelNewGame(); assert.equal(s.current.value.notes[2],'下一局');
  s.requestClearOpponent(); s.confirmNewGame();
  assert.equal(s.current.value.history.length,0); assert.equal(s.current.value.notes.join(''), '');
  assert.equal(JSON.stringify(s.teams.value.red), own);
  await h.close();
});

test('legacy games keep current cards while malformed notes and histories are sanitized', async () => {
  const h = harness(), {restoreTeam} = h.load('utils/decrypto.js');
  const old = restoreTeam({code:[2,1,4],round:3,words:['甲','乙','丙','丁']});
  assert.deepEqual(Array.from(old.code),[2,1,4]); assert.deepEqual(Array.from(old.notes),['','','','']);
  assert.deepEqual(Array.from(old.history),[]);
  const bad=restoreTeam({notes:['有效',null,{},'a'.repeat(1200)],history:[null,{round:1,code:[1,1,2]},{round:2,code:[3,2,1]}]});
  assert.equal(bad.notes[0],'有效'); assert.equal(bad.notes[1],''); assert.equal(bad.notes[2],''); assert.ok(bad.notes[3].length<=1000);
  assert.deepEqual(JSON.parse(JSON.stringify(bad.history)),[{round:2,code:[3,2,1]}]);
  await h.close();
});

test('hint input events save in both native H5 and mini-program event formats', async () => {
  const h = harness(), {state:s} = h.component('pages/decrypto/index.vue');
  assert.equal(typeof s.noteInput, 'function');
  s.noteInput(0, {target:{value:'我方网页输入'}});
  s.selectTeam('blue'); s.noteInput(2, {detail:{value:'对方小程序输入'}});
  assert.equal(h.read('decrypto').teams.red.notes[0], '我方网页输入');
  assert.equal(h.read('decrypto').teams.blue.notes[2], '对方小程序输入');
  await h.close();
});

test('expanded builtin library is unique, playable and keeps publisher and curated sources separate', async () => {
  const h = harness(), words = h.load('utils/decrypto-words.js');
  assert.ok(words.BUILTIN_WORDS.length >= 1000);
  assert.equal(new Set(words.BUILTIN_WORDS).size, words.BUILTIN_WORDS.length);
  assert.ok(words.BUILTIN_WORDS.every(w => typeof w === 'string' && w.trim() === w && w.length > 0 && w.length <= 24));
  assert.equal(words.PUBLISHER_WORDS.length,135);
  for (const word of ['蜻蜓','骨头','太阳','梦']) assert.ok(words.PUBLISHER_WORDS.includes(word));
  for (const word of ['饺子','火锅','春节','端午节','高铁','故宫','孙悟空','广场舞','竹子','时光机']) {
    assert.ok(words.CURATED_WORDS.includes(word), word);
  }
  assert.ok(words.WORD_DECKS.every(deck => deck.words.length > 0 && deck.name));
  const {state:s} = h.component('pages/decrypto/index.vue');
  s.newGame(); assert.equal(s.current.value.words.length,4);
  assert.ok(s.current.value.words.every(word=>words.BUILTIN_WORDS.includes(word)));
  assert.doesNotMatch(s.current.value.wordSource,/^官方公开词卡/);
  await h.close();
});

test('curated-word switch selects the actual builtin draw pool, saves locally and keeps this game intact', async () => {
  const h = harness({decrypto_library:{includeCurated:false}}), a = h.load('utils/decrypto-words.js');
  const {state:s} = h.component('pages/decrypto/index.vue');
  assert.equal(s.includeCurated?.value, false);
  assert.deepEqual(Array.from(s.activeBuiltinWords.value), Array.from(a.PUBLISHER_WORDS));
  s.newGame(); s.updateNote(0,'原局备注'); s.nextCode();
  const before = JSON.stringify(s.teams.value);
  s.toggleCurated();
  assert.equal(s.includeCurated.value,true);
  assert.deepEqual(Array.from(s.activeBuiltinWords.value),Array.from(a.BUILTIN_WORDS));
  assert.equal(JSON.stringify(s.teams.value),before);
  const settings=h.read('decrypto_library'); assert.equal(settings.includeCurated,true);
  await h.close();
  const reopened=harness({decrypto_library:settings}), {state:r}=reopened.component('pages/decrypto/index.vue');
  assert.equal(r.includeCurated.value,true);
  r.toggleCurated(); r.newGame();
  assert.ok(r.current.value.words.every(w=>a.PUBLISHER_WORDS.includes(w)));
  assert.equal(r.current.value.wordSource,'已核实词卡与官方公开译词');
  await reopened.close();
});

test('curated-word switch does not mix into an imported custom library', async () => {
  const h = harness({decrypto_library:{mode:'custom',words:['甲','乙','丙','丁','戊','己','庚','辛'],name:'我的词库',includeCurated:true}});
  const {state:s}=h.component('pages/decrypto/index.vue');
  s.newGame();
  assert.ok(s.current.value.words.every(w=>['甲','乙','丙','丁','戊','己','庚','辛'].includes(w)));
  assert.equal(s.current.value.wordSource,'我的词库');
  s.toggleCurated(); s.newGame(); s.confirmNewGame();
  assert.ok(s.current.value.words.every(w=>['甲','乙','丙','丁','戊','己','庚','辛'].includes(w)));
  await h.close();
});


test('limited verified library enables extras by default while preserving saved choices', async () => {
  for (const setting of [undefined, {}, {includeCurated:'false'}, {includeCurated:true}, {includeCurated:false}]) {
    const h = harness(setting === undefined ? {} : {decrypto_library:setting});
    const words = h.load('utils/decrypto-words.js');
    assert.ok(words.PUBLISHER_WORDS.length < 300);
    const {state:s} = h.component('pages/decrypto/index.vue');
    const enabled = setting?.includeCurated !== false;
    assert.equal(s.includeCurated.value, enabled);
    assert.deepEqual(Array.from(s.activeBuiltinWords.value), Array.from(enabled ? words.BUILTIN_WORDS : words.PUBLISHER_WORDS));
    await h.close();
  }
});

test('physical photo keywords are included in the verified pool and deduplicated against extras', async () => {
  const h = harness(), words = h.load('utils/decrypto-words.js');
  const base = ['银行','午餐','恐怖','雪橇','雷暴','军队','得克萨斯州','爱尔兰小妖精'];
  const anniversary = ['拉链','威胁','信念','等候室','现场演唱会','自动售货机'];
  assert.deepEqual(Array.from(words.PUBLISHER_WORD_DECKS.find(d=>d.id==='base-physical-photos')?.words || []),base);
  assert.deepEqual(Array.from(words.PUBLISHER_WORD_DECKS.find(d=>d.id==='anniversary-physical-photos')?.words || []),anniversary);
  for (const word of [...base,...anniversary]) {
    assert.ok(words.PUBLISHER_WORDS.includes(word),word);
    assert.ok(!words.CURATED_WORDS.includes(word),word);
    assert.equal(words.BUILTIN_WORDS.filter(w=>w===word).length,1);
  }
  await h.close();
});
