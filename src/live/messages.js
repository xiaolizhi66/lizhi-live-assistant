export function roomNumber(input) {
  const text = input.trim();
  if (/^\d{1,20}$/.test(text)) return text;
  return text.match(/^(?:https?:\/\/)?live\.douyin\.com\/(\d{1,20})\/?(?:[?#].*)?$/i)?.[1] || '';
}

export function parseRow(row) {
  if (!row || typeof row.line !== 'string' || typeof row.name !== 'string') return null;
  const line = row.line.replace(/\s+/g, ' ').trim();
  let name = row.name.replace(/[：:]\s*$/, '').trim();
  const notice = row.notice === true && typeof row.comment !== 'string';
  if (notice && !name) name = line.match(/^(.{1,60}?)[：:]/)?.[1].trim() || '';
  let text = name && line.includes(name) ? line.slice(line.indexOf(name) + name.length).trim() : line;
  if (notice && name) text = text.replace(/^[：:]\s*/, '');
  // Chat text is never interpreted as a gift, even if it repeats the exact gift wording.
  if (typeof row.comment === 'string' || /[：:]/.test(text)) {
    const parts = line.match(/^(.{1,40}?)[：:]\s*(.+)$/);
    name ||= parts?.[1].trim();
    const comment = (row.comment || parts?.[2] || '').replace(/^[：:]\s*/, '').trim();
    return name && comment ? { kind: 'comment', name, comment } : null;
  }

  const follow = text.match(/^(.*?)(?:(?:已|刚刚)?关注了?\s*(?:该主播|主播|你|本直播间|直播间)|成为了?(?:主播|你)的粉丝)(?:啦|了)?[!！。]?$/);
  if (follow) {
    const prefix = follow[1].trim();
    if ((name && !prefix) || (!name && prefix && !/(?:取消|不再|没有|请|未)$/.test(prefix))) {
      return { kind: 'follow', name: name || prefix };
    }
  }
  const notices = [
    ['join', /^(.*?)(?:来了|(?:进入|加入)了?直播间)[!！]?$/],
    ['like', /^(.*?)(?:为主播点赞了?|给主播点了赞|点亮了爱心)[!！]?$/]
  ];
  for (const [kind, pattern] of notices) {
    const match = text.match(pattern);
    if (match && (name || match[1].trim())) return { kind, name: name || match[1].trim() };
  }
  const gift = text.match(/^(.*?)(?:送出|赠送|送给主播|送了)了?\s*(.*)$/);
  if (!gift || !(name || gift[1].trim())) return null;
  const value = gift[2].trim();
  const suffix = value.match(/[xX×*]\s*(\d+)$/);
  const prefix = value.match(/^(\d+)\s*[个朵支辆份枚颗只]/);
  const label = value.replace(suffix?.[0] || prefix?.[0] || '', '').trim();
  const count = Math.min(99999, Math.max(1, Number(suffix?.[1] || prefix?.[1] || 1)));
  return { kind: 'gift', name: name || gift[1].trim(), gift: label || '礼物', count };
}
