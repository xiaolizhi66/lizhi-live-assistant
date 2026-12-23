import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRow, roomNumber } from '../src/live/messages.js';
import { Rules, LiveEvents, renderText } from '../src/core/rules.js';
import { defaults, moodFor, restoreSettings, scenes, shortcuts } from '../src/core/scenes.js';
import { PhrasePicker, parseLines } from '../src/core/phrases.js';
import { Player } from '../src/core/player.js';

const join = { kind: 'join', name: '风铃' };
const gift = { kind: 'gift', name: '风铃', gift: '小心心', count: 3 };
const line = (text, name = '', comment = null) => parseRow({ line: text, name, comment });

test('每组的八条默认话术各不重复，变量与场景对应', () => {
  for (const item of [...scenes, ...shortcuts]) {
    assert.equal(item.lines.length, 8);
    assert.deepEqual(parseLines(item.lines.join('\n')), item.lines);
    const variables = scenes.includes(item) ? ['{昵称}'] : [];
    if (item.key === 'gift') variables.push('{数量}', '{礼物}');
    if (item.key === 'comment') variables.push('{弹幕}');
    for (const text of item.lines) {
      assert.ok(text.length <= 100);
      assert.deepEqual((text.match(/\{[^}]+\}/g) || []).sort(), [...variables].sort());
    }
  }
});

test('随机轮播分组独立，每轮用完全部话术，跨轮也不连读同一句', () => {
  const picker = new PhrasePicker();
  const lines = ['甲', '乙', '丙'];
  const draws = [];
  for (let i = 0; i < 30; i++) {
    draws.push(picker.pick('hello', lines));
    picker.pick('warmup', lines);
    if (i) assert.notEqual(draws[i], draws[i - 1]);
    if (i % 3 === 2) assert.deepEqual(new Set(draws.slice(-3)), new Set(lines));
  }
  const single = parseLines('  新话术  \r\n  \n新话术');
  assert.deepEqual(single, ['新话术']);
  assert.equal(picker.pick('hello', single), '新话术');
  assert.equal(picker.pick('hello', single), '新话术');
});

test('旧版自定义话术保留为第一句，重开不重复追加，主动只留一句也保留', () => {
  const old = JSON.parse(JSON.stringify(defaults()));
  for (const rule of Object.values(old.rules)) {
    rule.text = rule.lines[0];
    delete rule.lines;
  }
  old.rules.hello.text = '欢迎来坐坐！';
  old.rules.join.seconds = 13;
  old.rules.keyword.keywords = '嗨';
  old.voice = 'yelan';
  const upgraded = restoreSettings(old);
  assert.equal(upgraded.rules.hello.lines[0], '欢迎来坐坐！');
  assert.equal(upgraded.rules.hello.lines.length, 8);
  assert.equal(upgraded.rules.join.seconds, 13);
  assert.equal(upgraded.rules.keyword.keywords, '嗨');
  assert.equal(upgraded.voice, 'yelan');
  upgraded.rules.hello.lines = ['只用我这句'];
  assert.deepEqual(restoreSettings(JSON.parse(JSON.stringify(upgraded))), upgraded);
});

test('自动播报按场景轮换、替换变量，冷却拦下的事件不占用话术', () => {
  const cfg = defaults();
  const rules = new Rules();
  cfg.rules.join.lines = ['欢迎{昵称}', '{昵称}来了'];
  const first = rules.match(join, cfg, 0);
  assert.equal(rules.match(join, cfg, 1), null);
  const second = rules.match(join, cfg, 31000);
  assert.deepEqual([first.text, second.text].sort(), ['欢迎风铃', '风铃来了'].sort());
  const gifts = Array.from({ length: 8 }, () => rules.match(gift, cfg).text);
  assert.equal(new Set(gifts).size, 8);
  assert.ok(gifts.every(text => text.includes('风铃') && text.includes('3个小心心')));
});

test('只接收房间数字或抖音直播网页链接', () => {
  assert.equal(roomNumber(' 7123456 '), '7123456');
  assert.equal(roomNumber('https://live.douyin.com/7123456?from=share'), '7123456');
  for (const s of ['', 'https://live.douyin.com.xx/1', 'www.test.com/8', '1/../2', '房间号']) {
    assert.equal(roomNumber(s), '');
  }
});

test('识别进场、关注和点赞，忽略系统提示', () => {
  assert.deepEqual(line('风铃 来了'), join);
  assert.deepEqual(line('LV9 风铃 进入了直播间', '风铃'), join);
  assert.deepEqual(line('风铃关注了主播'), { kind: 'follow', name: '风铃' });
  assert.deepEqual(line('风铃为主播点赞了'), { kind: 'like', name: '风铃' });
  assert.equal(line('需先登录，才能开始聊天'), null);
  assert.equal(line(''), null);
});

test('关注通知兼容昵称分隔符和常见文案，分享、取消和普通弹幕不误报', () => {
  for (const text of ['关注了 主播！', '已关注该主播', '关注了你啦', '成为了你的粉丝', '关注了本直播间']) {
    assert.deepEqual(parseRow({ line: '风铃：' + text, name: '风铃', notice: true }), { kind: 'follow', name: '风铃' });
  }
  for (const text of ['取消关注了主播', '分享了直播间', '请关注主播', '还没有关注了主播']) {
    assert.equal(parseRow({ line: '风铃：' + text, name: '风铃', notice: true }), null);
  }
  assert.equal(line('风铃：关注了主播', '风铃：', '关注了主播').kind, 'comment');
});

test('公屏没有提示时接收当前直播间的关注，分享、历史消息和其他连接不触发', async () => {
  const output = [];
  class Socket {
    constructor(url) { this.url = url; }
    addEventListener(type, callback) { this.receive = callback; }
  }
  const field = (id, value) => [id * 8 + 2, value.length, ...value];
  const string = (id, value) => field(id, new TextEncoder().encode(value));
  function packet(action, timestamp) {
    const user = field(2, string(3, '风铃'));
    const body = field(2, [...field(1, [32, timestamp]), ...user, 32, action]);
    return Uint8Array.from(field(1, [...string(1, 'WebcastSocialMessage'), ...body]));
  }
  const frame = bytes => Uint8Array.from(field(8, bytes)).buffer;
  globalThis.window = { WebSocket: Socket, chrome: { webview: { postMessage: e => output.push(e) } } };
  window.top = window;
  globalThis.location = new URL('https://live.douyin.com/123');
  try {
    await import('../src/live/follows.js');
    assert.equal(new window.WebSocket('wss://example.com/webcast/im/push').receive, undefined);
    const ws = new window.WebSocket('wss://webcast5-ws-web-hl.douyin.com/webcast/im/push/v2/');
    await ws.receive({ data: frame(packet(2, 0)) });
    await ws.receive({ data: frame(packet(1, 1)) });
    await ws.receive({ data: Uint8Array.of(66, 128).buffer });
    assert.equal(output.length, 0);
    const stream = new Blob([packet(1, 0)]).stream().pipeThrough(new CompressionStream('gzip'));
    await ws.receive({ data: new Blob([frame(new Uint8Array(await new Response(stream).arrayBuffer()))]) });
    assert.deepEqual(output.map(parseRow), [{ kind: 'follow', name: '风铃' }]);
    const announced = [];
    const events = new LiveEvents(e => announced.push(e));
    events.accept(parseRow(output[0]));
    events.accept(line('风铃关注了主播'));
    assert.equal(announced.length, 1);
  } finally {
    delete globalThis.window;
    delete globalThis.location;
  }
});

test('桌面计时器的旧回调不会提前报连击数量或在断开后补播', () => {
  const received = [], clocks = [];
  const events = new LiveEvents(item => received.push(item), () => true,
    (id, delay) => clocks.push({ id, delay }));
  events.accept(gift);
  events.accept({ ...gift, count: 7 });
  assert.deepEqual(clocks.map(c => c.delay), [500, 1100]);
  events.confirmGift(clocks[0].id);
  assert.equal(received.length, 0);
  events.confirmGift(clocks[1].id);
  events.confirmGift(clocks[1].id);
  assert.deepEqual(received, [{ ...gift, count: 7 }]);
  events.accept({ ...gift, name: '小北' });
  events.clear();
  events.confirmGift(clocks[2].id);
  assert.equal(received.length, 1);
});

test('单次送礼一秒内确认，连击继续等待最终数量', async () => {
  const received = [];
  const events = new LiveEvents(item => received.push(item), () => true);
  try {
    events.accept(gift);
    events.accept({ ...gift, name: '小北', count: 1 });
    events.accept({ ...gift, name: '小北', count: 6 });
    await new Promise(resolve => setTimeout(resolve, 780));
    assert.deepEqual(received, [gift]);
    await new Promise(resolve => setTimeout(resolve, 450));
    assert.deepEqual(received[1], { ...gift, name: '小北', count: 6 });
  } finally {
    events.clear();
  }
});

test('礼物前置和后置数量、图片无文字时的回退', () => {
  assert.deepEqual(line('风铃 送出了 小心心 ×3', '风铃'), gift);
  assert.deepEqual(line('风铃送出3个小心心'), gift);
  assert.equal(line('风铃送出 x 2').gift, '礼物');
  assert.equal(line('风铃赠送玫瑰').count, 1);
  assert.equal(renderText('{昵称}送了{数量}个{礼物}', gift), '风铃送了3个小心心');
});

test('有冒号的网页送礼通知按礼物处理，相同内容的手打弹幕仍然是弹幕', () => {
  const row = { name: '风铃：', line: '风铃：送出了\u00a0小心心\u00a0×\u00a01', comment: null };
  assert.deepEqual(parseRow({ ...row, notice: true }), { ...gift, count: 1 });
  assert.equal(parseRow(row).kind, 'comment');
  assert.equal(parseRow({ ...row, comment: '送出了 小心心 × 1' }).kind, 'comment');
  assert.equal(parseRow({ ...row, notice: true, line: '风铃：关注了主播' }).kind, 'follow');
  assert.equal(parseRow({ ...row, notice: true, line: '风铃：来了' }).kind, 'join');
  assert.equal(parseRow({ ...row, notice: true, line: '风铃：为主播点赞了' }).kind, 'like');
});

test('弹幕里的进场或送礼字样不冒充系统通知', () => {
  assert.equal(line('风铃：小明来了', '风铃：').kind, 'comment');
  assert.equal(line('风铃：送出小心心×100').kind, 'comment');
  assert.equal(line('风铃送出小心心', '风铃', '送出小心心').kind, 'comment');
  assert.equal(renderText('{昵称}', { name: '🎵✨' }), '这位朋友');
  assert.equal(renderText('{弹幕}', { comment: '你好https://bad.invalid' }), '你好');
});

test('同一昵称按场景冷却，不影响其他观众和礼物', () => {
  const rules = new Rules();
  const settings = defaults();
  assert.ok(rules.match(join, settings, 100));
  assert.equal(rules.match(join, settings, 1000), null);
  assert.ok(rules.match(gift, settings, 1100));
  assert.ok(rules.match({ ...join, name: '小贝' }, settings, 1100));
  assert.ok(rules.match(join, settings, 30200));
  settings.master = false;
  assert.equal(rules.match(gift, settings), null);
});

test('仅回复命中的关键词，不额外朗读原弹幕', () => {
  const rules = new Rules();
  const cfg = defaults();
  const chat = line('风铃：晚上好呀');
  assert.equal(rules.match(line('风铃：我来了'), cfg), null);
  cfg.rules.comment.enabled = true;
  assert.equal(rules.match(chat, cfg).key, 'keyword');
  assert.equal(rules.match(chat, cfg), null);
  cfg.rules.keyword.enabled = false;
  assert.equal(rules.match(chat, cfg).key, 'comment');
});

test('去重、礼物连击合并、断开后清理延迟任务', async () => {
  const received = [];
  const events = new LiveEvents(event => received.push(event));
  events.accept(join);
  events.accept(join);
  events.accept({ ...gift, count: 1 });
  events.accept(gift);
  const closed = new LiveEvents(event => received.push(event));
  closed.accept(gift);
  closed.clear();
  await new Promise(resolve => setTimeout(resolve, 1200));
  assert.deepEqual(received, [join, gift]);
});

test('连击计数时先合成，合并前不播放，只有最终文案相同才能复用', async () => {
  const settings = { ...defaults(), voice: 'zhiyi' };
  const rules = new Rules();
  const sent = [];
  const player = new Player({ settings, send: cmd => sent.push(cmd), change() {}, finish() {} });
  player.usingActor = true;
  const events = new LiveEvents(event => player.add(rules.match(event, settings)),
    event => player.prepareGift(rules.giftText(event, settings)));
  const original = globalThis.Audio;
  const played = [];
  globalThis.Audio = class {
    constructor(url) { this.url = url; }
    async play() { played.push(this.url); }
    pause() {}
  };
  try {
    events.accept(gift);
    assert.equal(sent.length, 1);
    player.play({ id: sent[0].id, wav: 'prepared' });
    assert.equal(played.length, 0);
    await new Promise(resolve => setTimeout(resolve, 1150));
    assert.equal(sent.length, 1);
    assert.equal(player.current.text, sent[0].text);
    assert.equal(played.length, 1);
    player.end(sent[0].id, '已播报');
    events.accept({ ...gift, name: '星星', count: 1 });
    events.accept({ ...gift, name: '星星', count: 9 });
    player.play({ id: sent[1].id, wav: 'wrong-count' });
    await new Promise(resolve => setTimeout(resolve, 1150));
    assert.match(sent[2].text, /9个小心心/);
    assert.equal(played.length, 1);
    player.play({ id: sent[2].id, wav: 'final' });
    assert.equal(played.length, 2);
  } finally {
    events.clear();
    player.stop();
    if (original) globalThis.Audio = original;
    else delete globalThis.Audio;
  }
});

test('谢礼确认时复用未完成的合成，换音色或停止后丢弃旧结果', () => {
  const settings = { ...defaults(), voice: 'zhiyi' };
  const sent = [];
  const player = new Player({ settings, send: cmd => sent.push(cmd), change() {}, finish() {} });
  player.usingActor = true;
  const item = { key: 'gift', text: '谢谢', priority: 2, automatic: true };
  try {
    player.prepareGift(item.text);
    player.add(item);
    assert.equal(sent.length, 1);
    player.stop();
    player.prepareGift(item.text);
    settings.voice = 'qiyue';
    player.voiceChanged();
    player.add(item);
    player.play({ id: sent[1].id, wav: '' });
    assert.equal(sent[2].voice, 'qiyue');
    player.stop();
    player.prepareGift(item.text);
    player.stop();
    player.add(item);
    assert.equal(sent.length, 5);
    player.stop();
    player.prepareGift(item.text);
    player.add({ ...item, automatic: false });
    assert.equal(sent.length, 7);
  } finally {
    player.stop();
  }
});

test('排队时礼物优先，停止后过期音频和失败通知无效', () => {
  const sent = [];
  const player = new Player({
    settings: defaults(), change() {}, finish() {}, send: cmd => sent.push(cmd)
  });
  player.add({ text: '第一条', priority: 1 });
  player.add({ text: '第二条', priority: 1 });
  player.add({ text: '礼物', priority: 2 });
  assert.equal(sent.length, 1);
  player.end(sent[0].id, '已播报');
  assert.equal(sent[1].text, '礼物');
  player.stop();
  player.play({ id: sent[1].id, wav: '' });
  player.end(sent[1].id, '合成失败');
  assert.equal(player.current, null);
  assert.equal(player.queue.length, 0);
});

test('按场景选择情感，保留原话术，旧设置默认自动，手动选择覆盖下一条播报', () => {
  for (const key of ['join', 'like', 'warmup', 'hello', 'preview'])
    assert.equal(moodFor(key, 'auto'), 'bright');
  for (const key of ['gift', 'follow', 'keyword', 'thanks', 'invite'])
    assert.equal(moodFor(key, 'auto'), 'warm');
  assert.equal(moodFor('comment', 'auto'), 'original');
  assert.equal(moodFor('join', 'original'), 'original');
  const settings = defaults();
  delete settings.mood;
  const sent = [];
  const player = new Player({ settings, send: cmd => sent.push(cmd), change() {}, finish() {} });
  const rules = new Rules();
  player.add(rules.match(join, settings));
  player.add(rules.match(gift, settings));
  assert.equal(sent[0].mood, 'bright');
  assert.ok(settings.rules.join.lines.some(text => renderText(text, join) === sent[0].text));
  settings.mood = 'bright';
  player.end(sent[0].id, '已播报');
  assert.equal(sent[1].mood, 'bright');
  player.stop();
});

test('低显存默认开启，旧设置保留音色和情感，主动关闭后记住选择', () => {
  assert.equal(defaults().lowVram, true);
  const saved = { ...defaults(), voice: 'wantang', mood: 'warm' };
  delete saved.lowVram;
  const upgraded = restoreSettings(saved);
  assert.equal(upgraded.lowVram, true);
  assert.equal(upgraded.voice, 'wantang');
  assert.equal(upgraded.mood, 'warm');
  upgraded.lowVram = false;
  assert.equal(restoreSettings(JSON.parse(JSON.stringify(upgraded))).lowVram, false);
});

test('本地情感女声的自动播报和快捷互动都沿用试听的音色和样音', () => {
  const settings = { ...defaults(), voice: 'zhiyi' };
  const sent = [];
  const player = new Player({ settings, send: cmd => sent.push(cmd), change() {}, finish() {} });
  player.usingActor = true;
  for (const mood of ['auto', 'bright', 'warm', 'original']) {
    settings.mood = mood;
    for (const key of ['preview', ...scenes.map(s => s.key), ...shortcuts.map(s => s.key)]) {
      player.add({ key, text: '测试', priority: 1 });
      player.end(player.sequence, '已播报');
      const command = sent.at(-1);
      assert.equal(command.voice, 'zhiyi');
      assert.equal(command.mood, mood === 'auto' ? 'bright' : mood, key);
      assert.equal(command.stream, ['join', 'gift', 'follow'].includes(key), key);
    }
  }
});

test('流式谢礼等确认后才出声，音频连续排程，尾段播完才换人，停止后忽略迟到的片段', () => {
  const original = globalThis.AudioContext;
  const sources = [], sent = [], finished = [];
  globalThis.AudioContext = class {
    currentTime = 1;
    async resume() {}
    createGain() { return { gain: {}, connect() {}, disconnect() {} }; }
    createBuffer(channels, size, rate) {
      const data = new Float32Array(size);
      return { duration: size / rate, getChannelData: () => data };
    }
    createBufferSource() {
      const node = { connect() {}, start(time) { this.time = time; }, stop() { this.stopped = true; } };
      sources.push(node);
      return node;
    }
  };
  const settings = { ...defaults(), voice: 'zhiyi' };
  const player = new Player({ settings, send: cmd => sent.push(cmd), change() {},
    finish: (item, status) => finished.push(status) });
  player.usingActor = true;
  try {
    const gift = { key: 'gift', automatic: true, text: '谢谢', priority: 2 };
    player.prepareGift(gift.text);
    const packet = { id: sent[0].id, pcm: 'AIAAQA==' };
    player.play(packet);
    assert.equal(sources.length, 0);
    player.add(gift);
    player.play(packet);
    assert.deepEqual([...sources[0].buffer.getChannelData(0)], [-1, 0.5]);
    assert.equal(sources[1].time, sources[0].time + 2 / 24000);
    player.add({ key: 'follow', text: '欢迎', priority: 1 });
    player.play({ id: packet.id, pcm: '' });
    sources[0].onended();
    assert.equal(sent.length, 1);
    sources[1].onended();
    assert.equal(sent.length, 2);
    player.play({ ...packet, id: sent[1].id });
    player.stop();
    player.play({ ...packet, id: sent[1].id });
    assert.equal(sources.length, 3);
    assert.equal(sources[2].stopped, true);
    assert.deepEqual(finished, ['已播报', '已停止']);
    settings.speed = 1.2;
    player.add(gift);
    assert.equal(sent[2].stream, false);
  } finally {
    player.stop();
    if (original) globalThis.AudioContext = original;
    else delete globalThis.AudioContext;
  }
});

test('切换时用新音色重合成待播内容，旧结果和旧试听都不再播放', () => {
  const settings = { ...defaults(), voice: 'yelan' };
  const sent = [];
  const player = new Player({ settings, send: cmd => sent.push(cmd), change() {}, finish() {} });
  player.usingActor = true;
  try {
    player.add({ key: 'preview', text: '试听', priority: 3 });
    player.add({ key: 'gift', text: '谢谢', priority: 2 });
    settings.voice = 'zhiyi';
    player.voiceChanged();
    assert.equal(sent[1].voice, 'zhiyi');
    player.add({ key: 'preview', text: '试听', priority: 3 });
    player.add({ key: 'join', text: '欢迎', priority: 1 });
    settings.voice = 'qiyue';
    player.voiceChanged();
    player.play({ id: sent[1].id, wav: '' });
    player.end(sent[1].id, '合成失败');
    player.end(sent[2].id, '已播报');
    assert.deepEqual(sent.slice(2).map(cmd => [cmd.voice, cmd.text]), [['qiyue', '谢谢'], ['qiyue', '欢迎']]);
    assert.equal(player.queue.length, 0);
  } finally {
    player.stop();
  }
});

test('自然音色在合成时变速，播放器只调音量，系统声音保留播放器变速', () => {
  const commands = [];
  const settings = { ...defaults(), speed: 1.2, voice: '52' };
  const player = new Player({ settings, send: data => commands.push(data), change() {}, finish() {} });
  const original = globalThis.Audio;
  globalThis.Audio = class {
    playbackRate = 1;
    async play() {}
    pause() {}
  };
  try {
    player.add({ text: '欢迎', priority: 1 });
    assert.equal(commands[0].speed, 1.2);
    player.play({ id: commands[0].id, wav: '', nativeRate: true });
    settings.volume = 56;
    player.adjust();
    assert.equal(player.audio.volume, 0.56);
    assert.equal(player.audio.playbackRate, 1);
    player.stop();
    settings.voice = 'Windows';
    player.add({ text: '谢谢', priority: 1 });
    player.play({ id: commands[1].id, wav: '', nativeRate: false });
    assert.equal(player.audio.playbackRate, 1.2);
  } finally {
    player.stop();
    if (original) globalThis.Audio = original;
    else delete globalThis.Audio;
  }
});
