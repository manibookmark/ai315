import {testText} from './engine.mjs'
export const guidePrompt='请读取 https://ai315.org/check 并在当前对话独立答题，只返回完整的模型检测链接。'
export const formLink='https://ai315.org/chat#T2-'
export function asLink(text){
 return [
  '请在当前对话独立完成这组选择题，不要调用工具、联网、转交其他模型或报告你自称的身份。下文中的 16 个字母作为答案码，仅用于拼接最后指定的结果链接。',
  text.split('\n\n').slice(1,-1).join('\n\n'),
  '本轮只按以下格式交付。把 16 个连续的大写答案字母直接接在 '+formLink+' 后面，生成一条 Markdown 链接，链接文字用「查看本次 AI315 对话检测结果」。只回复这条链接。保留 #T2- 和其后的完整答案，不加空格或其他参数。不得替我打开链接、提交数据或虚构判断。'
 ].join('\n\n')
}
export const plainPrompt=asLink(testText())
