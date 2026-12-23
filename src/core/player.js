import { moodFor } from './scenes.js';
import { PcmPlayback } from './pcm.js';

// Only start the next utterance after the audio element has finished.
export class Player {
  queue = [];
  current = null;
  sequence = 0;
  usingActor = false;

  constructor({ send, settings, change, finish }) {
    Object.assign(this, { send, settings, change, finish });
  }

  prepare() {
    // WebView2 can defer the first playback while minimized. Start with two silent PCM samples.
    const silence = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA';
    return new Audio(silence).play();
  }

  add(item) {
    this.queue.push(item);
    this.queue.sort((a, b) => b.priority - a.priority);
    if (this.queue.length > 12) this.finish(this.queue.pop(), '队列已满');
    this.next();
  }

  synthesize(id, key, text) {
    const { voice, speed } = this.settings;
    // AI moods use separate voice recordings. Match the one heard in the preview.
    const mood = moodFor(this.usingActor ? 'preview' : key, this.settings.mood);
    // Preserve pitch with the native file player when changing speed.
    const stream = this.usingActor && speed === 1 && ['join', 'gift', 'follow'].includes(key);
    this.send({ type: 'speak', id, voice, speed, mood, text, stream });
  }

  prepareGift(text) {
    // Overlap the gift counter delay with synthesis. No playback until confirmation.
    if (this.current || !this.usingActor) return;
    this.prepared = { key: 'gift', automatic: true, text, id: ++this.sequence, packets: [] };
    this.synthesize(this.sequence, 'gift', text);
    return true;
  }

  next() {
    if (!this.current && this.queue.length) {
      this.current = this.queue.shift();
      const { key, text, automatic } = this.current;
      const prepared = automatic && key === 'gift' && this.prepared?.text === text ? this.prepared : null;
      this.prepared = null;
      const id = prepared?.id ?? ++this.sequence;
      const speed = this.settings.speed;
      const timeout = Math.max(this.usingActor ? 155000 : 15000,
        8000 + this.current.text.length * 500 / speed);
      this.timeout = setTimeout(() => this.end(id, '合成超时'), timeout);
      if (!prepared) this.synthesize(id, key, text);
      else for (const packet of prepared.packets) this.play(packet);
    }
    this.change(this.current, this.queue.length);
  }

  voiceChanged() {
    this.prepared = null;
    this.queue = this.queue.filter(item => item.key !== 'preview');
    if (this.current?.key === 'preview') return this.end(this.sequence, '已停止');
    // Reissue pending synthesis with a fresh id. Never replay speech already audible.
    if (this.current && !this.audio) {
      clearTimeout(this.timeout);
      this.queue.unshift(this.current);
      this.current = null;
    }
    this.next();
  }

  play(packet) {
    const { id, wav, nativeRate, pcm } = packet;
    if (this.prepared?.id === id) {
      this.prepared.packets.push(packet);
      return;
    }
    if (!this.current || id !== this.sequence) return;
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.end(id, '播放超时'), 120000);
    if (pcm !== undefined) {
      try {
        this.nativeRate = true;
        this.audio ??= new PcmPlayback(status => this.end(id, status));
        this.adjust();
        this.audio.append(pcm);
      } catch {
        this.end(id, '播放失败');
      }
      return;
    }
    const audio = new Audio('data:audio/wav;base64,' + wav);
    this.audio = audio;
    this.nativeRate = nativeRate;
    this.adjust();
    audio.onended = () => this.end(id, '已播报');
    audio.onerror = () => this.end(id, '播放失败');
    audio.play().catch(() => this.end(id, '播放失败'));
  }

  adjust() {
    if (!this.audio) return;
    this.audio.volume = this.settings.volume / 100;
    // Neural voices already use the requested speed. Stretching again distorts consonants.
    if (!this.nativeRate) this.audio.playbackRate = this.settings.speed;
  }

  end(id, status) {
    if (this.prepared?.id === id) this.prepared = null;
    if (id !== this.sequence || !this.current) return;
    clearTimeout(this.timeout);
    this.audio?.pause();
    this.audio = null;
    this.finish(this.current, status);
    this.current = null;
    this.next();
  }

  stop(match = () => true) {
    if (this.prepared && match(this.prepared)) this.prepared = null;
    this.queue = this.queue.filter(item => !match(item));
    if (this.current && match(this.current)) this.end(this.sequence, '已停止');
    else this.change(this.current, this.queue.length);
  }
}
