import {counts} from './modeltrace/prompts.mjs'

export const suite='ai315-fingerprint-f1'
export function validClaim(value){
  if(value==='')return true
  return typeof value==='string' && value.trim()===value &&
    /^[A-Za-z0-9][A-Za-z0-9 ._:/()+-]{0,79}$/.test(value) &&
    !/(?:\/\/|\.\.|@|^(?:javascript|data|file|https?|mailto):|(?:^|\W)(?:sk-|gh[pousr]_|github_pat_|bearer |AIza|AKIA|secret|token|api[_-]?key))/i.test(value)
}

// Enforce a tiny numeric-only format before invoking either third-party scorer.
// Invalid entries must not turn snippets of prose, identifiers or URLs into answers.
export function parseSample(replies,answers=null){
  if(!Array.isArray(replies)||replies.length!==counts.length)throw Error('需要三组独立作答。')
  const seen=[],normalized=[]
  for(const [i,text] of replies.entries()){
    const error=()=>Error('第 '+(i+1)+' 组格式有误，请用逗号分隔 1 到 355 的整数。')
    if(typeof text!=='string'||text.length>4096||!/^[0-9,，、 \t\r\n]+$/.test(text))throw error()
    const parts=text.trim().split(/[ \t\r\n]*[,，、][ \t\r\n]*|[ \t\r\n]+/)
    if(parts.length>512||parts.some(t=>!/^[1-9]\d{0,2}$/.test(t)||Number(t)>355))throw error()
    if(parts.length<Math.ceil(counts[i]*0.55))throw Error('第 '+(i+1)+' 组过短，无法完成两库对照。')
    const scored=parts.slice(0,counts[i])
    if(seen.some(other=>other.slice(0,scored.length).every((v,j)=>v===scored[j])))
      throw Error('有两组作答相同或截自同一段，无法比较。')
    seen.push(scored)
    normalized.push(parts.join(','))
  }
  if(answers!==null&&(typeof answers!=='string'||!/^[A-D]{16}$/.test(answers)||answers.length!==16))
    throw Error('辅助题答案应为 16 个大写 A、B、C 或 D。')
  return {replies:normalized,answers}
}
// T2 is optional. Preserve all three validated numeric rows if the only defect
// is the length of a clearly recognizable answer code. Never accept free text.
function independent(replies,raw){
  if(raw===undefined)return parseSample(replies)
  if(!/^[a-dA-D][a-dA-D, \t]{0,63}$/.test(raw))throw Error('辅助题只能填写选项字母。')
  const code=raw.replace(/[, \t]/g,'').toUpperCase()
  if(code.length===16)return parseSample(replies,code)
  return {...parseSample(replies),auxiliarySkipped:true}
}
export function parseFragment(hash){
  if(typeof hash!=='string'||!hash.startsWith('#F1-')||hash.length>16000)return null
  const segments=hash.slice(4).replace(/%2c/gi,',').split('-')
  if(![3,4].includes(segments.length)||segments.slice(0,3).some(t=>!/^[0-9,]+$/.test(t)))return null
  try{return independent(segments.slice(0,3),segments[3])}
  catch{return null}
}
const wordNums=Object.freeze({
  zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,
  eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,
  twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100
})
function cleanNumericRow(line,expected){
  const stripped=line.trim().replace(/^(?:第\s*[123一二三]\s*组|group\s*[123]|g[123])\s*[:：　\t ]+/i,'').replace(/[。.；;]$/,'').trim()
  if(!/^[0-9a-zA-Z,，、 \t-]+$/.test(stripped))return stripped
  const rawTokens=stripped.split(/[ \t]*[,，、][ \t]*|[ \t]+/)
  if(rawTokens.length>512)return stripped
  let wordSlips=0
  const tokens=[]
  for(const tok of rawTokens){
    if(/^\d{1,3}$/.test(tok)){tokens.push(tok);continue}
    const low=tok.toLowerCase()
    if(Object.hasOwn(wordNums,low)){
      wordSlips++
      tokens.push(String(wordNums[low]))
      continue
    }
    return stripped
  }
  const inRange=tokens.filter(t=>{const n=Number(t);return n>=1&&n<=355})
  const rangeSlips=tokens.length-inRange.length
  const totalSlips=wordSlips+rangeSlips
  // Upstream scorers filter 1..355; rescue <=3 single-token boundary or number-word BPE slips (e.g. 0, 356, "sixty") on full rows.
  if(totalSlips>0&&totalSlips<=3&&inRange.length>=Math.ceil(expected*0.55))return inRange.join(',')
  if(wordSlips>0)return stripped
  return tokens.join(',')
}
export function parseLines(text){
  if(typeof text!=='string'||text.length>14000)throw Error('输入过长。')
  const rows=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(s=>s.trim())
  if(rows.length!==3&&rows.length!==4)throw Error('请将三组数字各写一行，可在第四行填写辅助题答案。')
  return independent(rows.slice(0,3).map((r,i)=>cleanNumericRow(r,counts[i])),rows[3]?.trim())
}
