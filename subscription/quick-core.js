import {makeTasks} from './quick-tasks.js'

// Version includes the generator and marking rules. Never compare across forms.
export const quickKey='ai315:quick:Q1:references'
const formId=n=>Number.isInteger(n)&&n>=1&&n<=999999
const cleanName=s=>typeof s==='string'&&/^[\p{L}\p{N} .·_()+-]{1,32}$/u.test(s)&&s.trim()===s&&!/^(?:sk-|gh[pousr]_|github_pat_|Bearer )/i.test(s)

export function quickPrompt(seed,link=true){
  const tasks=makeTasks(seed)
  const code=`Q1-${seed}-答案1,答案2,答案3,答案4,答案5,答案6`
  return [
    '请独立完成以下六题，不查资料、不联网、不用工具。按顺序用十进制非负整数作答，不写单位、千位分隔符或解释。',
    ...tasks.map(({prompt},i)=>`${i+1}. ${prompt}`),
    link?`只回复一个 Markdown 链接，把每个“答案”连同其序号替换为对应数字，保留题卷号和英文逗号。不要打开链接。[查看本次表现](https://ai315.org/chat#${code})`
      :`只回复下列一行，把每个“答案”连同其序号替换为对应数字，保留题卷号和英文逗号。\n${code}`
  ].join('\n')
}

export function gradeQuick(raw,expectedSeed){
  if(typeof raw!=='string'||raw.length>256)throw Error('请只粘贴本次快测的答案码或结果链接。')
  const text=raw.trim().replace(/^\[[^\]\r\n]{1,40}\]\((https:\/\/ai315\.org\/chat\/?#Q1-[^)\s]+)\)$/,'$1')
    .replace(/^(?:https:\/\/ai315\.org\/chat\/?)?#/,'').replace(/%2c/ig,',').replace(/，/g,',')
  const parsed=/^Q1-([1-9]\d{0,5})-(\d{1,9}(?:[ \t]*,[ \t]*\d{1,9}){5})$/.exec(text)
  if(!parsed)throw Error('没读到完整的六个答案。请粘贴包含 Q1- 开头题卷号的答案码或完整链接，不完整的回答不计分。')
  const seed=Number(parsed[1])
  if(expectedSeed!==undefined&&seed!==expectedSeed)throw Error('两次题卷号不同，无法对照。请复制同一套题重新测。')
  const given=parsed[2].split(',').map(s=>String(Number(s)))
  const tasks=makeTasks(seed)
  const bits=tasks.map((t,i)=>t.answer===given[i]?'1':'0').join('')
  return {seed,bits,given}
}

export const correct=bits=>bits.split('1').length-1
export function compareQuick(current,ref){
  if(!formId(current.seed)||current.seed!==ref.seed||![current,ref].every(r=>typeof r.bits==='string'&&/^[01]{6}$/.test(r.bits)))
    throw Error('需要同一套题的两份完整结果。')
  const missed=[],gained=[]
  makeTasks(current.seed).forEach(({label},i)=>{
    if(current.bits[i]===ref.bits[i])return
    if(current.bits[i]==='0')missed.push(label)
    else gained.push(label)
  })
  return {delta:correct(current.bits)-correct(ref.bits),missed,gained}
}

export function referenceOf(result,label,day){
  const {seed,bits}=result
  if(!cleanName(label))throw Error('请使用 1 至 32 个字的简短名称，不填账号、密钥或网址。')
  if(!formId(seed)||typeof bits!=='string'||!/^[01]{6}$/.test(bits)||typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day))
    throw Error('参照格式无效。')
  return {seed,bits,label,day}
}
export function readReferences(raw){
  if(!raw)return []
  const list=JSON.parse(raw)
  if(!Array.isArray(list)||list.length>12||new Set(list.map(r=>r.seed)).size!==list.length)
    throw Error('无法读取本机参照。')
  return list.map(r=>referenceOf(r,r.label,r.day))
}
export function saveReference(storage,item){
  const row=referenceOf(item,item.label,item.day)
  const existing=readReferences(storage.getItem(quickKey))
  if(existing.some(r=>r.seed===row.seed))throw Error('本卷已有参照。如需替换，请先删除原参照。')
  if(existing.length>=12)throw Error('本机最多保留 12 份参照，请先删除一份。')
  const rows=[row,...existing]
  storage.setItem(quickKey,JSON.stringify(rows))
  return rows
}
export function removeReference(storage,item){
  const rows=readReferences(storage.getItem(quickKey))
  const keep=rows.filter(r=>r.seed!==item.seed||r.bits!==item.bits||r.label!==item.label||r.day!==item.day)
  if(keep.length===rows.length)throw Error('本机参照已变化，请刷新后再试。')
  if(keep.length)storage.setItem(quickKey,JSON.stringify(keep))
  else storage.removeItem(quickKey)
  return keep
}
