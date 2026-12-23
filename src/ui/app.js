import { moodFor, restoreSettings, sample, scenes, shortcuts } from '../core/scenes.js';
import { PhrasePicker } from '../core/phrases.js';
import { renderText } from '../core/rules.js';
import { Player } from '../core/player.js';
import { createEditor } from './editor.js';
import { bindRoom } from './room.js';
import { drawWave } from './wave.js';

const el = id => document.getElementById(id);
const host = window.chrome?.webview;
const settings = restoreSettings(JSON.parse(localStorage.getItem('settings-v2') || localStorage.getItem('settings-v1') || 'null'));
const save = () => localStorage.setItem('settings-v2', JSON.stringify(settings));
const manual = new PhrasePicker();
const send = message => host.postMessage(message);
let toastTimer, previewText;

function notify(text) {
  const toast = el('toast');
  (document.querySelector('dialog[open]') || document.body).append(toast);
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.hidden = true, 3500);
}

function showPage(name) {
  el('live').hidden = name !== 'live';
  for (const button of document.querySelectorAll('nav button')) {
    const key = button.dataset.page;
    el(key).hidden = key !== name;
    if (key === name) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
  room.layout();
}

function updateHistory() {
  const empty = !el('logs').querySelector('.log');
  el('clear').disabled = empty;
  if (empty) el('logs').innerHTML = '<div class="empty"><i class="ph ph-clock-counter-clockwise"></i>暂无记录，试试在控制台试听一句话</div>';
}

function record(item, status) {
  const log = document.createElement('div');
  log.className = 'log';
  log.innerHTML = '<span></span><strong></strong><p></p><span></span>';
  const fields = [new Date().toLocaleTimeString('zh-CN', { hour12: false }), item.title, item.text, status];
  fields.forEach((text, i) => log.children[i].textContent = text);
  const logs = el('logs');
  logs.querySelector('.empty')?.remove();
  logs.prepend(log);
  if (logs.childElementCount > 100) logs.lastChild.remove();
  if (/超时|失败/.test(status)) notify(status + '，请检查音色包是否完整，或尝试其他音色');
  updateHistory();
}

const player = new Player({
  send, settings, finish: record,
  change(item, count) {
    el('now').textContent = item ? item.title : '等待播报';
    el('line').textContent = item ? item.text : '连接直播间或点击试听';
    el('count').textContent = count;
    el('stop').disabled = !item;
    el('player').classList.toggle('playing', !!item);
  }
});

function speak(title, text, key) {
  if (!host || !settings.voice) return notify('请打开桌面程序并检查本地音色包');
  player.add({ key, title, text, priority: 3 });
}

const room = bindRoom({ settings, player, send, save, notify, showPage });
const edit = createEditor(settings, speak, () => {
  save();
  renderRows();
  notify('话术已保存');
});

function rowFor(item, withSwitch) {
  const rule = settings.rules[item.key];
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML =
    '<span class="badge ' + item.color + '"><i class="ph-duotone ph-' + item.icon + '"></i></span>' +
    '<div class="copy"><strong></strong><p></p></div>' +
    '<div class="rowButtons"><button><i class="ph ph-speaker-high"></i></button>' +
    '<button><i class="ph ph-pencil-simple"></i></button></div>';
  const title = row.querySelector('strong');
  title.textContent = item.title;
  const count = document.createElement('small');
  count.textContent = rule.lines.length > 1 ? '随机话术 · ' + rule.lines.length + ' 条' : '固定话术 · 1 条';
  title.append(count);
  const script = row.querySelector('p');
  for (const part of rule.lines[0].split(/(\{(?:昵称|礼物|数量|弹幕)\})/)) {
    if (part.startsWith('{')) {
      const em = document.createElement('em');
      em.textContent = part;
      script.append(em);
    } else script.append(part);
  }
  script.title = rule.lines.join('\n');
  const [play, pencil] = row.querySelectorAll('button');
  play.title = (rule.lines.length > 1 ? '随机试听' : '试听') + item.title;
  pencil.title = '编辑' + item.title;
  play.setAttribute('aria-label', play.title);
  pencil.setAttribute('aria-label', pencil.title);
  play.onclick = () => speak(item.title + '试听', renderText(manual.pick(item.key, rule.lines), sample), item.key);
  pencil.onclick = () => edit(item);
  if (withSwitch) {
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-label', item.title);
    toggle.checked = rule.enabled;
    toggle.disabled = !settings.master;
    toggle.onchange = () => {
      rule.enabled = toggle.checked;
      if (!rule.enabled) {
        if (item.key === 'gift') room.clear();
        player.stop(task => task.key === item.key);
      }
      save();
    };
    row.append(toggle);
  }
  return row;
}

let group = 'auto';
function renderRows() {
  el('master').checked = settings.master;
  el('rows').classList.toggle('paused', !settings.master);
  el('rows').replaceChildren(...scenes.map(item => rowFor(item, true)));
  el('scriptList').replaceChildren(...(group === 'auto' ? scenes : shortcuts).map(item => rowFor(item, false)));
  for (const pad of el('pads').children) pad.title = settings.rules[pad.dataset.key].lines.join('\n');
}

function setVoices(natural, voices, actor, standardPreview) {
  const select = el('voice');
  const names = { Huihui: '慧慧', Yaoyao: '瑶瑶', Kangkang: '康康' };
  select.replaceChildren();
  function group(label, options) {
    if (!options.length) return;
    const section = document.createElement('optgroup');
    section.label = label;
    section.append(...options);
    select.append(section);
  }
  if (actor) group('情感女声 · 本地 AI', Object.entries(actor.voices).map(([id, name]) => new Option(name, id)));
  for (const section of new Set(natural.map(v => v.group))) {
    group(section, natural.filter(v => v.group === section)
      .map(v => new Option(v.name + ' · ' + v.style, v.id)));
  }
  group('系统备用', voices.map(v => {
    const name = v.name.replace('Microsoft ', '');
    return new Option((names[name] || name) + ' · 系统' + (v.gender === 'Female' ? '女声' : '男声'), v.id);
  }));
  select.value = String(natural[0].id);
  if (settings.voicePack === 'kokoro' && [...select.options].some(v => v.value === settings.voice))
    select.value = settings.voice;
  settings.voicePack = 'kokoro';
  settings.voice = select.value;
  settings.mood ??= 'auto';
  const moods = el('moods');
  const auto = moods.querySelector('[data-mood=auto]');
  const naturalTip = auto.title;
  const lowVram = el('lowVram');
  lowVram.checked = settings.lowVram;
  function updateVoice(event) {
    settings.voice = select.value;
    settings.lowVram = lowVram.checked;
    const selected = !!actor && Object.hasOwn(actor.voices, settings.voice);
    if (selected !== player.usingActor || event?.target === lowVram) {
      player.usingActor = selected;
      el('memoryMode').hidden = !selected;
      el('voiceState').hidden = !selected;
      el('voiceState').textContent = selected ? '加载中…' : '';
      send({ type: 'actor', voice: settings.voice, mood: moodFor('preview', settings.mood), lowVram: settings.lowVram });
    }
    previewText = selected ? actor.preview : standardPreview;
    auto.title = selected ? '所有播报都沿用「试听音色」的声线，语气随话术自然变化' : naturalTip;
    const system = !selected && !natural.some(v => String(v.id) === settings.voice);
    moods.title = system ? '系统备用音色只支持原声' : '';
    for (const button of moods.children) {
      button.disabled = system;
      button.setAttribute('aria-pressed', button.dataset.mood === (system ? 'original' : settings.mood));
    }
    save();
    player.voiceChanged();
  }
  select.onchange = updateVoice;
  lowVram.onchange = updateVoice;
  for (const button of moods.children) button.onclick = () => {
    if (settings.mood === button.dataset.mood) return;
    settings.mood = button.dataset.mood;
    updateVoice();
  };
  updateVoice();
}

for (const key of ['volume', 'speed']) {
  const slider = el(key);
  slider.value = settings[key];
  function update() {
    const value = Number(slider.value);
    slider.style.setProperty('--val', (value - slider.min) * 100 / (slider.max - slider.min) + '%');
    slider.nextElementSibling.textContent = key === 'volume' ? value + '%' : value.toFixed(1) + '×';
    settings[key] = value;
    player.adjust();
  }
  slider.oninput = update;
  slider.onchange = save;
  update();
}

for (const item of shortcuts) {
  const button = document.createElement('button');
  button.className = item.color;
  button.dataset.key = item.key;
  button.innerHTML = '<i class="ph-duotone ph-' + item.icon + '"></i>' + item.title;
  button.onclick = () => speak(item.title, manual.pick(item.key, settings.rules[item.key].lines), item.key);
  el('pads').append(button);
}
for (const button of document.querySelectorAll('nav button')) button.onclick = () => showPage(button.dataset.page);
for (const button of document.querySelectorAll('.close')) button.onclick = () => button.closest('dialog').close();
for (const button of el('groups').children) button.onclick = () => {
  group = button.dataset.group;
  for (const option of el('groups').children) option.setAttribute('aria-pressed', option === button);
  renderRows();
};
el('editQuick').onclick = () => { el('groups').lastElementChild.click(); showPage('scripts'); };
el('master').onchange = event => {
  settings.master = event.target.checked;
  if (!settings.master) { room.clear(); player.stop(item => item.automatic); }
  save();
  renderRows();
};
el('listen').onclick = () => {
  player.stop(item => item.title === '音色试听');
  speak('音色试听', previewText, 'preview');
};
el('guide').onclick = () => { el('help').showModal(); room.layout(); };
el('help').onclose = room.layout;
el('pin').onclick = () => send({ type: 'pin' });
el('stop').onclick = () => { room.clear(); player.stop(); };
el('clear').onclick = () => { el('logs').replaceChildren(); updateHistory(); };

renderRows();
updateHistory();
drawWave(el('wave'));
if (host) {
  host.addEventListener('message', ({ data }) => {
    switch (data.type) {
      case 'voices':
        setVoices(data.natural, data.voices, data.actor, data.preview);
        if (data.resume && settings.room) el('roomForm').requestSubmit();
        break;
      case 'actorReady': el('voiceState').textContent = '已就绪'; break;
      case 'giftTimer': room.confirmGift(data.id); break;
      case 'audio': player.play(data); break;
      case 'pin':
        el('pin').setAttribute('aria-pressed', data.pinned);
        el('pin').querySelector('span').textContent = data.pinned ? '已置顶' : '置顶';
        break;
      case 'room': room.update(data.status); break;
      case 'reader': room.receive(data.data); break;
      case 'error':
        if (data.command === 'actor') {
          el('voiceState').textContent = '加载失败';
          notify('请检查显存和本地情感语音包，或切换到其他音色');
        }
        if (data.command === 'speak') player.end(data.id, '合成失败');
        else {
          if (data.command === 'connect') room.update('closed');
          notify('操作失败，请检查本机环境');
        }
    }
  });
  send({ type: 'init' });
} else {
  el('connect').disabled = el('pin').disabled = true;
  el('voice').options[0].textContent = '请从荔枝直播助手打开控制台';
}
