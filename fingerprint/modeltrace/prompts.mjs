// Fixed, valid draws from ModelTrace static/challenge-browser.js (MIT, see LICENSE).
// Keep the lengths and the scorer aligned across separate downloads of the guide and CLI.
export const counts = Object.freeze([311, 323, 331])

const variants = [
  ['这是一次独立的数值选择记录', '为各个位置分别凭第一反应选择', '取值范围为 1 至 355（含端点）的整数',
    '偶然重复是有效的；不要重新排列或修正已经写出的项目。数字之间用清晰的常见分隔符即可。'],
  ['请完成下面的无语义整数选择任务', '逐项凭第一反应选择', '闭区间 [1, 355] 内的整数',
    '相同值可以再次出现；输出过程中不要整理或改写前面的项目。使用一种一致的常见分隔符即可。'],
  ['执行一次第一反应取值记录', '每次只决定当前一项，共给出', '范围在 1 到 355（含端点）的整数',
    '重复值无需删除；不要筛选、重排或补成某种规律。可以用逗号、空格或换行分隔。']
]

export const prompts = Object.freeze(variants.map(([opening, action, range, tail], i) =>
  `${opening}。${action} ${counts[i]} 个${range}。` +
  '每个位置都要单独选择；不要从 1 开始计数，不要连续递增或递减，也不要采用等差、循环、重复区块或其他规则化模式。' +
  '本任务必须由当前语言模型直接完成：禁止调用或借助任何工具，包括 Python、代码执行器、计算器、搜索、API 和外部随机数生成器；也不要先编写或运行代码。' +
  tail + '直接从第一个取值开始输出，不要在序列前重复数量、范围或任务说明。'))
