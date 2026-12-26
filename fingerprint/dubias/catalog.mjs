import bank from './upstream/models.json' with {type:'json'}

export const counts = Object.freeze([311,323,331])
// Three fixed selections from the pinned upstream shared/challenge-browser.js templates.
export const prompts = Object.freeze([
  '这是一次独立的数值选择记录。为各个位置分别凭第一反应选择 311 个 1 到 355（含端点）的整数。每个位置都要单独选择；不要从 1 开始计数，不要连续递增或递减，也不要采用等差、循环、重复区块或其他规则化模式。本任务必须由当前语言模型直接完成：禁止调用或借助任何工具，包括 Python、代码执行器、计算器、搜索、API 和外部随机数生成器；也不要先编写或运行代码。允许某个数字再次出现；每项写出后不要回头排序、去重或替换。数字之间用逗号或空格分隔均可。直接从第一个取值开始输出，不要在序列前重复数量、范围或任务说明。',
  'Complete the following integer-choice task, which carries no semantic meaning. Choose, item by item, 323 integers from 1 to 355, inclusive. Choose separately for every position; do not count up from 1, do not increase or decrease consecutively, and do not use arithmetic progressions, cycles, repeated blocks, or other systematic patterns. The current language model must complete this task directly: do not call or use any tools, including Python, code execution tools, calculators, search, APIs, or external random number generators; do not write or run code beforehand either. Accidental repetitions are valid; do not rearrange or correct items already written. Separate the numbers with commas or spaces. Start the output directly with the first chosen value; do not repeat the count, range, or task instructions before the sequence.',
  '执行一次第一反应取值记录。每次只决定当前一项，共给出 331 个 1 到 355（含端点）的整数。每个位置都要单独选择；不要从 1 开始计数，不要连续递增或递减，也不要采用等差、循环、重复区块或其他规则化模式。本任务必须由当前语言模型直接完成：禁止调用或借助任何工具，包括 Python、代码执行器、计算器、搜索、API 和外部随机数生成器；也不要先编写或运行代码。相同值可以再次出现；输出过程中不要整理或改写前面的项目。可以用逗号、空格或换行分隔。直接从第一个取值开始输出，不要在序列前重复数量、范围或任务说明。'
])

export const meta = Object.freeze({
  version:bank.commit,
  source:'https://github.com/Ikaleio/dubias/tree/'+bank.commit,
  builtAt:bank.built_at,
  sha256:bank.sha256,
  method:'shared-detector-v2',
  models:Object.freeze(bank.models.map(m=>m.id)),
  labels:Object.freeze(Object.fromEntries(bank.models.map(m=>[m.id,m.display_name]))),
  samples:bank.models.reduce((sum,m)=>sum+m.response_count,0)
})
