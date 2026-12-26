import { MODES } from './public.mjs';

function exactObject(actual, expected) {
  return actual !== null && typeof actual === 'object' && !Array.isArray(actual) &&
    Object.keys(actual).length === Object.keys(expected).length &&
    Object.entries(expected).every(([key, value]) => Object.hasOwn(actual, key) && value === actual[key]);
}
function expectedJson(id, prompt, answer) {
  return {id, prompt, check: value => {
    try { return exactObject(JSON.parse(value.text), answer); }
    catch { return false; }
  }};
}
function plain(id, prompt, answer) {
  return {id, prompt, check: value => value.text.trim() === answer};
}
const tool = Object.freeze({
  name: 'set_window',
  description: 'Set the analysis window for the specified branch and number of days.',
  parameters: {
    type: 'object', additionalProperties: false, required: ['branch', 'days'],
    properties: {branch:{type:'string'}, days:{type:'integer'}}
  }
});
function toolTask() {
  return {
    id: 'tool', tool,
    prompt: '调用 set_window 一次，为分支 release 设置一周的分析窗口。只调用工具。',
    check: ({calls}) => calls.length === 1 && calls[0].name === tool.name &&
      exactObject(calls[0].args, {branch:'release', days:7})
  };
}

export function tasks(mode, day) {
  if (!Object.hasOwn(MODES, mode)) throw new Error('未知题型。');
  const list = [
    expectedJson('json',
      '将记录 item=glass; unit=3.5; quantity=4 转为一个 JSON 对象。仅含 name（商品名字符串）与 total（总价数值），不要解释。',
      {name:'glass', total:14}),
    plain('repair',
      '修正 JavaScript 函数 function first(xs){ return xs[0] || null }，要求保留 0、空字符串和 false，仅对 null 或 undefined 返回 null。只输出应当替换 || 的运算符，不要引号或代码块。',
      '??'),
    toolTask()
  ];
  if (mode === 'quick') return list;
  const index = Math.floor(Date.parse(day) / 86400000);
  const left = 31 + index % 37, right = 11 + index % 17;
  const rows = Array.from({length:420}, (_, i) => 'R'+(1000+i)+'='+((8317*i+103)%99991));
  list.push(
    plain('logic', 'C 紧挨在 D 的右边，B 在 D 的左边，A 紧挨在 B 的左边。ABCD 各用一次，按从左到右输出四个大写字母，无空格。', 'ABDC'),
    plain('unicode', '把「茶😀杯」按 Unicode 码点逆序，只输出结果，不含括号。', '杯😀茶'),
    expectedJson('trace', 'x=2，随后依次对 n=2,4,1 计算 x=3*x-n。只返回含 x（最终整数值）这一个键的 JSON 对象。', {x:23}),
    plain('context', '查表，返回 R1019 和 R1286 对应的值，用逗号隔开，不含空格或其他文字。\n'+rows.join('\n'),
      [19,286].map(i => (8317*i+103)%99991).join(',')),
    plain('rotation', '计算 ('+left+' × '+right+' + 8) 除以 13 的余数，仅返回十进制整数。', String((left * right + 8) % 13))
  );
  return list;
}
