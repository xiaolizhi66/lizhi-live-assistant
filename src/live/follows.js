// The embedded room can receive a public follow event without drawing a chat row.
// Listen on its existing live channel only. Never open a socket or forward raw frames.
(() => {
  if (window !== window.top || location.origin !== 'https://live.douyin.com' || !/^\/\d+\/?$/.test(location.pathname)) return;
  const started = Date.now();
  const decoder = new TextDecoder();

  // Only the protobuf fields needed for WebcastSocialMessage. Skip unrelated values,
  // including 64-bit IDs that aren't safe to represent as JavaScript numbers.
  function* fields(bytes, wanted) {
    let i = 0;
    function integer() {
      let value = 0;
      for (let shift = 0; shift < 70 && i < bytes.length; shift += 7) {
        const b = bytes[i++];
        value += (b & 127) * 2 ** shift;
        if (b < 128) return value;
      }
      throw new Error('Invalid varint');
    }
    while (i < bytes.length) {
      const tag = integer();
      const key = tag >>> 3;
      const wire = tag & 7;
      if (wire === 0) {
        const value = integer();
        if (key === wanted) yield value;
      } else if (wire === 2) {
        const length = integer();
        if (length > bytes.length - i) return;
        if (key === wanted) yield bytes.subarray(i, i + length);
        i += length;
      } else if (wire === 1) i += 8;
      else if (wire === 5) i += 4;
      else return;
    }
  }

  const field = (bytes, key) => fields(bytes, key).next().value;

  async function followFrame({ data }) {
    if (data instanceof Blob && data.size <= 1048576) data = await data.arrayBuffer();
    if (!(data instanceof ArrayBuffer) || data.byteLength > 1048576) return;
    let payload = field(new Uint8Array(data), 8);
    if (!(payload instanceof Uint8Array)) return;
    if (payload[0] === 31 && payload[1] === 139) {
      const reader = new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
      const chunks = [];
      let total = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > 4194304) return reader.cancel();
        chunks.push(value);
      }
      payload = new Uint8Array(await new Blob(chunks).arrayBuffer());
    }
    for (const message of fields(payload, 1)) {
      if (decoder.decode(field(message, 1)) !== 'WebcastSocialMessage') continue;
      const social = field(message, 2);
      if (!social || field(social, 4) !== 1) continue;
      const common = field(social, 1);
      const time = common && field(common, 4);
      const ms = time < 1e12 ? time * 1000 : time;
      if (ms && (ms < started - 2000 || ms < Date.now() - 30000)) continue;
      const user = field(social, 2);
      const name = user && decoder.decode(field(user, 3)).trim().slice(0, 60);
      if (name) window.chrome.webview.postMessage({ name, line: name + ' 关注了主播', notice: true });
    }
  }

  window.WebSocket = new Proxy(window.WebSocket, {
    construct(Target, args, newTarget) {
      const socket = Reflect.construct(Target, args, newTarget);
      const url = new URL(socket.url);
      if (url.protocol === 'wss:' && url.hostname.endsWith('.douyin.com') && url.pathname.startsWith('/webcast/im/push')) {
        socket.addEventListener('message', event => followFrame(event).catch(() => {}));
      }
      return socket;
    }
  });
})();
