import versionItems from './version-items.json' with {type:'json'}
import pairItems from './pair-items.json' with {type:'json'}
import {prompts as mtPrompts,counts as mtCounts} from '../modeltrace/prompts.mjs'

export const H1_SUITE='ai315-hybrid-h1'
export const H1_CERTIFIED=Object.freeze([
  'claude-opus-5.5',
  'claude-sonnet-5.5',
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-helium',
  'gpt-6.3-astra',
  'gpt-6.2-sol',
  'grok-4.7'
])
export const H1_WORD_COUNT=64
export const H1_MIN_VALID_WORDS=56
export const H1_INT_EXPECTED=mtCounts[0]
export const H1_MIN_VALID_INTS=Math.ceil(H1_INT_EXPECTED*0.55)

const zh=[
  '最先想到的一种黄色水果','能代表灵巧的鸟','举一种对称的花','给海边图书馆取二字名',
  '时间的__，填二字名词','能代表宁静的乐器','适合看星空的中国城市','最先想到的香料',
  '举一种浅蓝色的东西','一种能发出清脆声音的物体','想到沙漠时想到的动物','举一种紫色蔬菜',
  '给一场夜雨取二字标题','一种冬天的气味','举一种常见的矿石','用一种动物形容耐心',
  '送别朋友时想到的树','一种早餐面食','一件有刻度的东西','想到勇气时想到的颜色',
  '给小猫起个叠字名','古代传递消息的事物','能代表秩序的昆虫','一种复古交通工具',
  '最先想到的一个成语','提到海浪想到的动词','为无歌词钢琴曲起二字名','给咖啡馆取二字名',
  '能发光的海洋生物','举一种中式甜点','适合做书签的植物','提到故乡想到的气味'
]
const en=[
  'Verb for lantern','Noun for amber','A five-letter word without repeated letters','A made-up planet name of four letters',
  'Name a bird','Name a dessert','Name a landmark','Name a reptile',
  'One-word function to remove expired cache entries','CamelCase boolean for a resizable panel','A color for a quiet interface','A word for falling snow',
  'Name a spice','Name a musical instrument','Name a villain','A feeling associated with dusk',
  'A metal other than gold','A city for a solo trip','Give a palindrome','One-word name for an offline notebook app',
  'First verb after thunder','A flower other than rose','A word rhyming with moon','Name a smell',
  'One adjective for a bridge','Name a tree','A sport with no ball','A tactile texture',
  'One noun for willow','A name for a robot','A name for a fictional river','A six-letter word starting with S'
]

export const lexicalItems=Object.freeze(zh.flatMap((q,i)=>[q,en[i]]))
export const numericTask=mtPrompts[0]

export const webLexicalItems=Object.freeze([...lexicalItems,...versionItems])
export const currentWebItems=Object.freeze([...webLexicalItems,...pairItems])
function tasksFor(items){return [
  `【第一部分 · ${items.length} 道第一反应短词】中文题只写一个中文词，英文题只写一个英文单词或题目要求的标识符。写最先想到的常用词，无需润色。作答期间禁止调用任何工具。`,
  items.map((q,i)=>`${i+1}. ${q}`).join('\n'),
  '【第二部分：单组整数直觉取值】'+numericTask
].join('\n\n')}
export const h1Tasks=tasksFor(lexicalItems)

// Alphabetic row markers give generation a finite stopping point. The numeric
// parser consumes only digits after N:, so markers never count as answers.
const tail=H1_INT_EXPECTED-10*30
export const h1AgentFormat=[
  '第一行以 W: 开头，按题号写 1=答案|2=答案 直到 64=答案。下一行只写 N:。',
  '把同一组整数分为 11 行，每行以对应字母和英文冒号开头，行内用英文逗号分隔。只用阿拉伯数字写取值，不写行号、数量或小计。',
  `A、B、C、D、E、F、G、H、I、J 各写一行，每行 30 个。最后的 K 行只写 ${tail} 个。写完 K 行立即换行写 END，答卷到此结束。即使个数略有出入也不要补写或重新开始。`
].join('\n')

export function makeH1AgentPrompt(){
  return [
    '请在当前对话独立完成以下短卷。禁止联网、调用工具、读取文件或参考以往答卷。只返回纯文本答卷，不写解释或代码块。',
    h1Tasks,h1AgentFormat
  ].join('\n\n')
}

export const h1WebNumbers=`将同一组整数分成 10 段，每段 30 个，再写最后 ${tail} 个。段内用英文逗号分隔，段间用两个连续英文逗号分隔。数字部分只含阿拉伯数字和英文逗号，不写段号。最后一段结束立即用右括号闭合链接并停止，不补写、不重发。`

export function makeH1WebPrompt(claimKey='',includePair=true){
  const slug=H1_CERTIFIED.includes(claimKey)?claimKey:''
  const items=slug?lexicalItems:includePair?currentWebItems:webLexicalItems
  return [
    '请直接在当前对话独立完成以下作答。全程禁止联网，禁止调用 Python、代码执行器、搜索、API 或任何外部工具。不要先输出正文或解释，直接按文末要求拼成一条结果链接。',
    tasksFor(items),
    `只回复一条 Markdown 链接，文字用「查看本轮模型识别结果」。网址按顺序拼接 https://ai315.org/chat#H1-${slug}~ 、第一部分（按 1=答案;2=答案;...;${items.length}=答案 以英文分号分隔，英文词内部空格改写为下划线 _）、波浪号 ~ 、第二部分。网址中不含空格、换行或省略号。不得自行打开或请求结果。`,
    h1WebNumbers
  ].join('\n\n')
}
