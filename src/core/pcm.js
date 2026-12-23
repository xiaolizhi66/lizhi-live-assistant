// One clock for all packets. Scheduling each buffer on the previous end time
// avoids gaps introduced by waiting for DOM events or background timers.
let context;

export class PcmPlayback {
  constructor(finish) {
    context ??= new AudioContext({ sampleRate: 24000, latencyHint: 'interactive' });
    this.finish = finish;
    this.gain = context.createGain();
    this.gain.connect(context.destination);
    this.sources = new Set();
    this.until = 0;
    context.resume().catch(() => finish('播放失败'));
  }

  set volume(value) { this.gain.gain.value = value; }

  append(encoded) {
    if (!encoded) {
      this.complete = true;
      if (!this.sources.size) this.finish('已播报');
      return;
    }
    const bytes = atob(encoded);
    const buffer = context.createBuffer(1, bytes.length / 2, 24000);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const value = bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8);
      samples[i] = (value >= 32768 ? value - 65536 : value) / 32768;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.gain);
    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
      if (this.complete && !this.sources.size) this.finish('已播报');
    };
    const start = Math.max(context.currentTime + 0.015, this.until);
    source.start(start);
    this.until = start + buffer.duration;
  }

  pause() {
    this.gain.disconnect();
    for (const source of this.sources) {
      source.onended = null;
      source.stop();
    }
    this.sources.clear();
  }
}
