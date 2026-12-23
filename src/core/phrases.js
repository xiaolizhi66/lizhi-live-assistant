export function parseLines(text) {
  return [...new Set(text.split(/\r?\n/).map(line => line.trim()).filter(Boolean))];
}

export class PhrasePicker {
  groups = new Map();

  pick(key, lines) {
    const group = this.groups.get(key);
    const remaining = group?.lines === lines && group.remaining.length ? group.remaining : [...lines];
    // On a new round, keep the previous phrase for later in the round.
    const choices = remaining.length > 1 ? remaining.filter(line => line !== group?.last) : remaining;
    const last = choices[Math.floor(Math.random() * choices.length)];
    remaining.splice(remaining.indexOf(last), 1);
    this.groups.set(key, { lines, remaining, last });
    return last;
  }
}
