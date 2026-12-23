import { roomNumber, parseRow } from '../live/messages.js';
import { Rules, LiveEvents } from '../core/rules.js';

const states = {
  closed: ['未连接', ''],
  loading: ['连接中', '正在打开抖音直播间，网页已静音。'],
  waiting: ['等待互动', '已打开聊天区，等待首条消息。若网页提示登录，请先登录。'],
  active: ['已收到互动', ''],
  offline: ['未开播', '请确认房间号和开播状态，开播后重新连接。'],
  check: ['未找到聊天区', '请点「查看直播间」，确认抖音登录状态及聊天区是否正常。'],
  failed: ['连接失败', '请断开后检查网络、房间号，再重新连接。']
};

export function bindRoom({ settings, player, send, save, notify, showPage }) {
  const byId = id => document.getElementById(id);
  const room = byId('room');
  const badge = byId('connection');
  const hint = byId('roomHint');
  const viewport = byId('roomViewport');
  const rules = new Rules();
  const events = new LiveEvents(event => {
    const item = rules.match(event, settings);
    if (item && settings.voice) player.add(item);
  }, event => player.prepareGift(rules.giftText(event, settings)),
  (id, delay) => send({ type: 'giftTimer', id, delay }));
  let status = 'closed';
  let idle;

  function layout() {
    if (status === 'closed') return;
    if (byId('live').hidden || byId('help').open) return send({ type: 'roomBounds' });
    const rect = viewport.getBoundingClientRect();
    const pixels = value => Math.round(value * devicePixelRatio);
    send({ type: 'roomBounds', bounds: {
      X: pixels(rect.left), Y: pixels(rect.top), Width: pixels(rect.width), Height: pixels(rect.height)
    } });
  }
  window.addEventListener('resize', layout);

  function update(next) {
    if (!Object.hasOwn(states, next)) return;
    status = next;
    const connected = next !== 'closed';
    const [label, tip] = states[next];
    badge.textContent = label;
    badge.className = next === 'active' ? 'good' : connected ? 'warn' : '';
    hint.hidden = !tip;
    hint.textContent = tip;
    room.disabled = connected;
    byId('showRoom').hidden = !connected;
    if (!connected && !byId('live').hidden) showPage('console');
    byId('connect').querySelector('span').textContent = connected ? '断开连接' : '连接直播间';
    if (status !== 'active') clearTimeout(idle);
    if (!['active', 'waiting'].includes(status)) {
      events.clear();
      rules.last.clear();
      player.stop(item => item.automatic);
    }
  }

  room.value = settings.room;
  byId('roomForm').onsubmit = event => {
    event.preventDefault();
    if (status !== 'closed') return send({ type: 'disconnect' });
    const number = roomNumber(room.value);
    if (!number) {
      room.focus();
      notify('请填房间号或 live.douyin.com/数字 的完整链接');
      return;
    }
    room.value = settings.room = number;
    save();
    update('loading');
    player.prepare().catch(() => notify('请先点「试听音色」启动播放，再最小化助手'));
    send({ type: 'connect', room: number });
  };
  byId('showRoom').onclick = () => showPage('live');
  byId('backToConsole').onclick = () => showPage('console');
  return {
    layout,
    update,
    clear: () => events.clear(),
    confirmGift: id => events.confirmGift(id),
    receive(data) {
      if (status === 'closed') return;
      const row = JSON.parse(data);
      if (!row || typeof row !== 'object') return;
      if (['loading', 'waiting', 'check', 'offline'].includes(row.status)) return update(row.status);
      const event = parseRow(row);
      if (!event) return;
      if (status !== 'active') update('active');
      clearTimeout(idle);
      idle = setTimeout(() => {
        update('waiting');
        hint.textContent = '近两分钟未收到新互动。可点「查看直播间」，确认聊天区仍在更新。';
      }, 120000);
      if (settings.master && (event.kind === 'comment' || settings.rules[event.kind]?.enabled)) {
        events.accept(event);
      }
    }
  };
}
