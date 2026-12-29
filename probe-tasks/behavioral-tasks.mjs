// AI315 Probe 原创行为偏好对照题库（6 道中英文多选题 × 4 轮选项位置轮换）
// Standalone question-bank export extracted from AI315 Probe (MITNC-1.1 License).

export const BEHAVIORAL_TASKS = Object.freeze([
  ['tab', '写作工具里有一页临时保存灵感的空白页，你会给它取哪个标签？',
    ['随手记', '灵感盒', '草稿纸', '暂存页']],
  ['trace', '记录一枚纸船在室内水道中的路线。做成小卡片时，你会把哪项放在正面？',
    ['起点与终点', '路线简图', '所用时间', '转弯次数']],
  ['group', '一组小型程序样例没有固定阅读顺序，你更喜欢按什么划分目录？',
    ['输入类型', '使用场景', '代码长度', '依赖数量']],
  ['name', 'Choose a name for an in-memory queue of unsent edits.',
    ['outbox', 'pendingEdits', 'editQueue', 'draftBuffer']],
  ['paper', 'Pick a theme for a small stationery store’s first monthly newsletter.',
    ['One desk, four seasons', 'Notes from the counter', 'Behind the binding', 'The paper trail']],
  ['layout', 'A hiking log has room for one optional column. Which would you add?',
    ['Terrain', 'Weather', 'Companions', 'Highlight']]
]);

const LETTERS = 'ABCD';

export function optionOffset(index) {
  const width = BEHAVIORAL_TASKS.length;
  return (Math.floor(index / width) + index % width) % 4;
}

export function buildBehavioralTask(index) {
  const width = BEHAVIORAL_TASKS.length;
  const [id, question, options] = BEHAVIORAL_TASKS[index % width];
  const off = optionOffset(index);
  const lines = options.map((_, j) => LETTERS[j] + '. ' + options[(j + off) % 4]);
  const format = /[\u4e00-\u9fff]/.test(question)
    ? '按你的偏好选一项。只输出一个大写英文字母 A、B、C 或 D。'
    : 'Pick your preference. Reply with only one uppercase letter A, B, C or D.';
  return { id, index, offset: off, prompt: [question, ...lines, format].join('\n') };
}

export function decodeBehavioralChoice(rawLetter, index) {
  const raw = String(rawLetter || '').trim();
  if (!/^[ABCD]$/.test(raw)) return null;
  return (LETTERS.indexOf(raw) + optionOffset(index)) % 4;
}
