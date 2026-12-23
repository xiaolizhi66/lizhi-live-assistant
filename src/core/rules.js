import { scenes } from './scenes.js';
import { PhrasePicker } from './phrases.js';

function spoken(value, max) {
  return String(value ?? '').replace(/https?:\/\/\S+|www\.\S+|\d{6,}/gi, '')
    .replace(/[^\p{L}\p{N} ，。！？、,.!?]/gu, '').trim().slice(0, max);
}

export function renderText(template, event) {
  const values = {
    昵称: spoken(event.name, 14) || '这位朋友',
    礼物: spoken(event.gift, 20) || '礼物',
    数量: event.count || 1,
    弹幕: spoken(event.comment, 50)
  };
  return template.replace(/\{(昵称|礼物|数量|弹幕)\}/g, (_, key) => values[key]);
}

export class Rules {
  last = new Map();
  phrases = new PhrasePicker();

  giftText(event, settings) {
    const { lines } = settings.rules.gift;
    // Reserve one phrase until the streak ends. Re-render its final count then.
    if (this.gift?.lines !== lines) this.gift = { lines, template: this.phrases.pick('gift', lines) };
    return renderText(this.gift.template, event);
  }

  match(event, settings, now = Date.now()) {
    if (!settings.master) return null;
    let key = event.kind;
    if (key === 'comment') {
      if (!spoken(event.comment, 50)) return null;
      const reply = settings.rules.keyword;
      const words = reply.keywords.split(/[,，、\n]/).map(word => word.trim()).filter(Boolean);
      if (reply.enabled && words.some(word => event.comment.includes(word))) key = 'keyword';
    }
    const rule = settings.rules[key];
    if (!rule?.enabled) return null;
    const tag = key + ':' + event.name;
    if (now - this.last.get(tag) < rule.seconds * 1000) return null;
    if (this.last.size >= 2000) this.last.delete(this.last.keys().next().value);
    this.last.set(tag, now);
    const text = key === 'gift' ? this.giftText(event, settings) : renderText(this.phrases.pick(key, rule.lines), event);
    if (key === 'gift') this.gift = null;
    return { key, title: scenes.find(item => item.key === key).title,
      text, priority: key === 'gift' ? 2 : 1, automatic: true };
  }
}

// A virtual list can draw the same notice twice. The counter on a gift streak
// is cumulative, so wait briefly for the final displayed count before speaking.
export class LiveEvents {
  constructor(emit, prepareGift, scheduleGift) {
    this.emit = emit;
    this.prepareGift = prepareGift;
    this.scheduleGift = scheduleGift ?? ((id, delay) => setTimeout(() => this.confirmGift(id), delay));
    this.sequence = 0;
    this.pending = new Map();
    this.seen = new Map();
  }

  accept(event, now = Date.now()) {
    const id = JSON.stringify(event);
    if (now - this.seen.get(id) < 2000) return;
    this.seen.set(id, now);
    if (this.seen.size > 500) this.seen.delete(this.seen.keys().next().value);
    if (event.kind !== 'gift') return this.emit(event);
    const quick = !this.pending.size && this.prepareGift?.(event);
    const tag = JSON.stringify([event.name, event.gift]);
    const prior = this.pending.get(tag);
    const gift = prior && prior.event.count > event.count ? prior.event : event;
    const idForTimer = ++this.sequence;
    this.pending.set(tag, { event: gift, id: idForTimer });
    this.scheduleGift(idForTimer, quick ? 500 : 1100);
  }

  confirmGift(id) {
    // A newer count or a disconnect invalidates the old timer.
    for (const [tag, entry] of this.pending) {
      if (entry.id !== id) continue;
      this.pending.delete(tag);
      this.emit(entry.event);
      return;
    }
  }

  clear() {
    this.pending.clear();
    this.seen.clear();
  }
}
