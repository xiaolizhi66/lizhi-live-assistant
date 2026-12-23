import { scenes, sample } from '../core/scenes.js';
import { renderText } from '../core/rules.js';
import { parseLines } from '../core/phrases.js';

export function createEditor(settings, speak, save) {
  const byId = id => document.getElementById(id);
  const dialog = byId('editor');
  const form = byId('editForm');
  const template = byId('template');
  const keywords = byId('keywords');
  const cooldown = byId('cooldown');
  let item;

  function currentLine() {
    const index = template.value.slice(0, template.selectionStart).split('\n').length - 1;
    return { number: index + 1, text: template.value.split('\n')[index].trim() };
  }

  function example() {
    const count = parseLines(template.value).length;
    byId('phraseCount').textContent = count > 1 ? count + ' 条 · 随机轮播' : count === 1 ? '1 条 · 固定播报' : '0 条';
    const { number, text } = currentLine();
    byId('preview').disabled = !text;
    byId('example').textContent = text ? '第 ' + number + ' 行　' + renderText(text, sample) : '把光标放到想试听的那一行';
  }

  function fill(values) {
    template.value = values.lines.join('\n');
    template.setSelectionRange(0, 0);
    template.scrollTop = 0;
    keywords.value = values.keywords || '';
    cooldown.value = values.seconds || 0;
    template.setCustomValidity('');
    keywords.setCustomValidity('');
    example();
  }

  function validate() {
    const long = template.value.split('\n').findIndex(line => line.trim().length > 100);
    template.setCustomValidity(!template.value.trim() ? '请填写播报话术' : long < 0 ? '' : '第 ' + (long + 1) + ' 行超过 100 字');
    keywords.setCustomValidity(item.key === 'keyword' && !keywords.value.replace(/[，,、\s]/g, '') ? '请填写触发词' : '');
    return form.reportValidity();
  }

  form.oninput = () => {
    template.setCustomValidity('');
    keywords.setCustomValidity('');
    example();
  };
  template.onclick = template.onkeyup = template.onselect = example;
  byId('reset').onclick = () => fill(item);
  byId('preview').onclick = () => {
    if (validate()) speak('话术试听', renderText(currentLine().text, sample), item.key);
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (!validate()) return;
    const rule = settings.rules[item.key];
    rule.lines = parseLines(template.value);
    if (item.key === 'keyword') rule.keywords = keywords.value.trim();
    if (!cooldown.disabled) rule.seconds = Number(cooldown.value);
    dialog.close();
    save();
  };

  return current => {
    item = current;
    const auto = scenes.includes(item);
    byId('editTitle').textContent = '编辑' + item.title + '话术';
    byId('keywordField').hidden = item.key !== 'keyword';
    byId('cooldownField').hidden = cooldown.disabled = !auto || item.key === 'gift';
    const names = auto ? ['昵称'] : [];
    if (item.key === 'gift') names.push('数量', '礼物');
    if (item.key === 'comment') names.push('弹幕');
    byId('tokens').replaceChildren(...names.map(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '{' + name + '}';
      button.onclick = () => {
        template.setRangeText(button.textContent, template.selectionStart, template.selectionEnd, 'end');
        template.focus();
        template.setCustomValidity('');
        example();
      };
      return button;
    }));
    fill(settings.rules[item.key]);
    dialog.showModal();
  };
}
