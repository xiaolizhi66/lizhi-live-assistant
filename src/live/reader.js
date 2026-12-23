// Runs only in the muted room view. Read newly rendered chat rows, never the chat input.
(() => {
  const send = message => window.chrome.webview.postMessage(message);
  const selectors = [
    '.webcast-chatroom___item',
    '[class*="webcast-chatroom___follow-message"]',
    '[class*="webcast-chatroom___bottom-message"]',
    '[class*="webcast-chatroom___bottom_message"]'
  ].join(',');
  const seen = new WeakMap();
  let root, status, observer;
  const started = Date.now();

  // A real gift may use the same nickname separator as chat. Its verb and
  // counter are separate nodes, unlike a viewer typing the same sentence.
  function hasGiftParts(item) {
    if (item.querySelector('[class*="___gift"], [class*="gift-message"]')) return true;
    if (!/(?:送出|赠送|送给主播|送了)/.test(item.textContent)) return false;
    const nodes = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    let verb = false;
    while (nodes.nextNode()) {
      const part = nodes.currentNode.data.trim();
      if (/^(?:送出|赠送|送给主播|送了)了?$/.test(part)) verb = true;
      if (verb && /^[×xX*]\s*\d*$/.test(part)) return true;
    }
    return verb && !item.querySelector('[class*="content-with-emoji-text"]') && !!item.querySelector('img');
  }

  function scan(initial = false) {
    for (const row of root.querySelectorAll(selectors)) {
      if (row.parentElement.closest(selectors)) continue;
      if (!row.getClientRects().length) continue;
      const content = row.textContent;
      if (seen.get(row) === content) continue;
      seen.set(row, content);
      const nickname = row.querySelector('[class*="webcast-chatroom___nickname"]');
      const comment = row.querySelector('[class*="content-with-emoji-text"]');
      const item = row.cloneNode(true);
      item.querySelectorAll('[class*="___badge"]').forEach(badge => badge.remove());
      const gift = hasGiftParts(item);
      const follow = row.matches('[class*="___follow"], [class*="follow-message"]') ||
        !!item.querySelector('[class*="___follow"], [class*="follow-message"]') ||
        (!comment && nickname && /(?:关注了|已关注|成为了?.{1,12}的粉丝)/.test(item.textContent));
      const notice = gift || follow || (!comment && (row.matches('[class*="___bottom-message"], [class*="___bottom_message"]') ||
        !!item.querySelector('[class*="___like"], [class*="___member"]')));
      // Keep image labels for icon-only gifts, without repeating a visible gift name.
      const giftName = gift && content.replace(/^.*?(?:送出|赠送|送给主播|送了)了?/, '')
        .replace(/[×xX*]\s*\d+\s*$/, '').trim();
      item.querySelectorAll('img').forEach(img => img.replaceWith(giftName ? '' : img.alt || img.title || ''));
      const line = item.textContent.trim().slice(0, 300);
      if (!line) continue;
      if (!initial) send({
        line, name: nickname?.textContent.trim().slice(0, 60) || '',
        notice, comment: notice ? null : comment?.textContent.trim().slice(0, 160) ?? null
      });
    }
  }

  function check() {
    const chat = document.querySelector('.webcast-chatroom') || document.querySelector('[data-e2e="chatroom"]');
    const offline = /直播已结束|主播暂未开播|主播不在直播|直播间不存在|直播间已关闭/.test(document.body.innerText.slice(0, 600));
    const next = offline ? 'offline' : chat ? 'waiting' : Date.now() - started > 15000 ? 'check' : 'loading';
    if (next !== status) { status = next; send({ status }); }
    const target = offline ? null : chat;
    if (root === target) return;
    observer?.disconnect();
    root = target;
    if (!root) return;
    scan(true);
    observer = new MutationObserver(() => scan());
    observer.observe(root, { childList: true, characterData: true, subtree: true });
  }
  check();
  setInterval(check, 3000);
})();
