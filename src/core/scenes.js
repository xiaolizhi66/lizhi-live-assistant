export const scenes = [
  { key: 'join', title: '进场欢迎', icon: 'hand-waving', color: 'blue', enabled: true, seconds: 30,
    lines: [
      '欢迎{昵称}来到直播间，快来坐坐吧！',
      '哎呀，{昵称}来啦，刚好赶上咱们聊天。',
      '{昵称}，欢迎呀！今天是第一次来吗？',
      '给{昵称}留个前排，坐这儿吧！',
      '嗨，{昵称}，很高兴在这儿见到你。',
      '{昵称}，进来歇会儿，咱们慢慢聊。',
      '欢迎{昵称}，想聊点什么呀？',
      '看见你啦，{昵称}，跟你打个招呼！'
    ] },
  { key: 'gift', title: '礼物感谢', icon: 'gift', color: 'pink', enabled: true, seconds: 0,
    lines: [
      '感谢{昵称}送来的{数量}个{礼物}，谢谢支持！',
      '哇，{数量}个{礼物}！谢谢你呀，{昵称}。',
      '{昵称}，你送的{数量}个{礼物}收到啦，真开心！',
      '这{数量}个{礼物}是{昵称}送的呀，谢谢你的心意。',
      '谢谢{昵称}，这{数量}个{礼物}让我开心了好一会儿！',
      '{昵称}，谢谢你的{数量}个{礼物}，给你比个心。',
      '哎呀，{昵称}送了{数量}个{礼物}，有点惊喜呢！',
      '{数量}个{礼物}，收到！谢谢{昵称}来捧场。'
    ] },
  { key: 'follow', title: '关注感谢', icon: 'user-plus', color: 'violet', enabled: true, seconds: 30,
    lines: [
      '谢谢{昵称}的关注，常来玩呀！',
      '{昵称}，看到你点关注啦，下次见面还要打招呼哦。',
      '又认识一位新朋友，谢谢{昵称}的关注！',
      '谢谢你关注我，{昵称}，以后咱们就是熟人啦。',
      '{昵称}，谢谢关注！有空就来坐坐。',
      '收到{昵称}的关注了，真开心能认识你。',
      '谢谢{昵称}点了关注，以后找我就方便啦。',
      '嗨，{昵称}，谢谢你愿意关注这个小小的直播间。'
    ] },
  { key: 'like', title: '点赞感谢', icon: 'heart', color: 'orange', enabled: false, seconds: 60,
    lines: [
      '谢谢{昵称}的小心心，感谢你的点赞！',
      '看见{昵称}在点赞啦，谢谢你呀！',
      '{昵称}，收到你的小红心了，回你一个大大的心。',
      '这颗小心心，我收下啦，谢谢{昵称}！',
      '谢谢{昵称}给直播间点了个赞！',
      '{昵称}，你点的爱心飘过来啦。',
      '小红心亮起来了，谢谢{昵称}的鼓励！',
      '给{昵称}也点个赞，谢谢你来捧场。'
    ] },
  { key: 'comment', title: '弹幕朗读', icon: 'chat-teardrop-text', color: 'green', enabled: false, seconds: 10,
    lines: [
      '{昵称}说，{弹幕}',
      '来，看看{昵称}发的这条，{弹幕}',
      '{昵称}的留言是，{弹幕}',
      '刚看到{昵称}说，{弹幕}',
      '读一下{昵称}的弹幕，{弹幕}',
      '{昵称}在公屏上说，{弹幕}',
      '这条是{昵称}发的，{弹幕}',
      '听听{昵称}怎么说，{弹幕}'
    ] },
  { key: 'keyword', title: '关键词互动', icon: 'sparkle', color: 'purple', enabled: true, seconds: 20,
    keywords: '你好，在吗，晚上好', lines: [
      '{昵称}，你好呀！今天过得怎么样？',
      '我在呢，{昵称}，想聊点什么？',
      '嗨，{昵称}！刚看到你的消息。',
      '{昵称}，这声招呼我收到啦！',
      '你好呀，{昵称}，今天忙不忙？',
      '在这儿呢，{昵称}，很高兴见到你。',
      '{昵称}，你好！你那边天气怎么样？',
      '哈喽，{昵称}，来陪我们聊会儿吧。'
    ] }
];

export const shortcuts = [
  { key: 'hello', title: '欢迎大家', icon: 'confetti', color: 'blue', lines: [
    '欢迎新来的朋友们，进来一起聊聊天吧！',
    '刚进来的朋友，先跟你们打个招呼，大家好呀！',
    '新朋友，老朋友，都来啦？快找个舒服的位置坐下。',
    '欢迎大家！想说话就聊两句，想安静听会儿也挺好。',
    '嗨，刚刷到这里的朋友，很高兴遇见你。',
    '欢迎进来坐坐，手边有杯喝的就更好啦。',
    '来啦？今天咱们放松一点，边看边聊。',
    '给刚进来的朋友留个前排，咱们一起聊！'
  ] },
  { key: 'thanks', title: '感谢支持', icon: 'heart', color: 'pink', lines: [
    '感谢大家的支持和陪伴，有你们真好！',
    '谢谢你们把时间留给我，陪我聊了这么久。',
    '刚才那些暖心的话我都记住啦，谢谢大家。',
    '谢谢每一位愿意停下来听我说话的朋友。',
    '有人聊天，有人安静地陪着，这种感觉真好。',
    '谢谢大家来捧场，给你们比个心！',
    '你们在这儿，我说起话来都更有劲了。',
    '忙了一天还能在这儿碰个面，真好，谢谢你们。'
  ] },
  { key: 'invite', title: '求个关注', icon: 'user-plus', color: 'violet', lines: [
    '喜欢咱们直播间的朋友，记得点个关注，下次开播见！',
    '想下次接着聊的话，点个关注就能找到我啦。',
    '聊得来的朋友，欢迎点个关注，以后常见面。',
    '怕下次找不到这里？可以先点个关注哦。',
    '喜欢今天的内容，就关注一下吧，下回见！',
    '要是觉得这儿挺有意思，欢迎关注，常来坐坐。',
    '还想看我下次播什么？点个关注，咱们下次见。',
    '咱们留个联系吧，点一下关注就好。'
  ] },
  { key: 'warmup', title: '活跃气氛', icon: 'fire', color: 'orange', lines: [
    '大家都是从哪里来的呀？在公屏上聊一聊吧！',
    '今天有没有什么小事，让你突然开心了一下？',
    '要是现在能点一份夜宵，你们最想吃什么？',
    '最近有没有一首歌，让你忍不住单曲循环？',
    '你们是喜欢早起，还是越到晚上越精神呀？',
    '如果明天放一天假，你会出门逛逛，还是在家睡个懒觉？',
    '用一个词形容今天的心情，你会选哪个词？',
    '你们现在是一边忙一边听，还是正躺着看直播呀？'
  ] }
];

export const sample = { name: '小星星', gift: '小心心', count: 3, comment: '主播晚上好' };

export function moodFor(key, choice) {
  if (['bright', 'warm', 'original'].includes(choice)) return choice;
  if (['join', 'like', 'hello', 'warmup', 'preview'].includes(key)) return 'bright';
  if (['gift', 'follow', 'keyword', 'thanks', 'invite'].includes(key)) return 'warm';
  return 'original';
}

export function defaults() {
  return {
    master: true, volume: 80, speed: 1, voice: '', mood: 'auto', lowVram: true, room: '',
    rules: Object.fromEntries([...scenes, ...shortcuts].map(item => [item.key, {
      lines: [...item.lines], enabled: item.enabled, seconds: item.seconds, keywords: item.keywords
    }]))
  };
}

export function restoreSettings(saved) {
  if (!saved) return defaults();
  saved.lowVram ??= true;
  for (const item of [...scenes, ...shortcuts]) {
    const rule = saved.rules[item.key];
    if (rule.lines) continue;
    // Old templates could contain newlines within one utterance.
    const original = rule.text.replace(/[\r\n]+/g, ' ').trim();
    rule.lines = [...new Set([original, ...item.lines.slice(1)])];
    delete rule.text;
  }
  return saved;
}
