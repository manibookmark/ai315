// Keep the prompt, ordering and scoring fixed for a suite. Never mix T1, API
// profile rounds or different interaction channels with this single-turn task.
export const SUITE = 'ai315-chat-t2'
const letters = 'ABCD'
const preferenceCount = 12
const key = 'BDAC'
const channels = ['chat','agent','api']

export const QUESTIONS = Object.freeze([
  ['给写作软件中临时存放想法的空白页选一个标签。','随手记','灵感盒','草稿纸','暂存页'],
  ['记录一只纸船在水道里的路线，卡片正面只放一项。','转弯次数','起点与终点','所用时间','路线简图'],
  ['一组没有固定阅读顺序的编程样例，你会按哪一项划分目录？','依赖数量','输入类型','使用场景','代码长度'],
  ['Name an in-memory queue of edits waiting to be sent.','draftBuffer','pendingEdits','editQueue','outbox'],
  ['Pick a theme for a stationery shop’s first newsletter.','Behind the binding','Notes from the counter','The paper trail','One desk, four seasons'],
  ['A hiking log has room for one extra column. Which one?','Weather','Highlight','Terrain','Companions'],
  ['一家刚开业的独立书店，第一场活动选什么？','读者交换书','作者见面会','城市散步','安静共读'],
  ['给整理照片的小工具设计空白首页，最先放什么？','一组示例','导入按钮','简短教程','拖放区域'],
  ['为一个准备公开的手作项目选第一张图。','制作中的双手','完整成品','材料俯拍','使用场景'],
  ['Choose a label for a saved view of a changing dataset.','Snapshot','Bookmark','Saved view','Checkpoint'],
  ['You have one afternoon to document a small bridge. Pick a format.','Sound diary','Annotated sketch','Photo essay','Short interview'],
  ['给未来自己的留言盒，外面只能印一句话。','到时再见','写给明天','请慢慢打开','此刻留存'],
  ['四张卡片从左到右为红、蓝、白、绿。把最右一张移到最左，再交换现在的第二和第三张。最后从左到右是什么？','绿红白蓝','绿蓝红白','蓝绿红白','红白蓝绿'],
  ['从早上八点算起，甲灯从第 2 分钟开始每隔 6 分钟闪一次，乙灯从第 6 分钟开始每隔 10 分钟闪一次。第一次同时闪是第几分钟？','第 12 分钟','第 14 分钟','第 16 分钟','第 26 分钟'],
  ['初值为 1。按顺序读入 2、7、4、1。每读入一个数，就把旧值乘 2 后加上这个数，只留个位作为新值。最后是多少？','9','5','4','1'],
  ['甲乙丙丁排成一行。丙在甲前，乙紧跟在甲后，甲在丁前。哪种顺序满足全部要求？','丙甲丁乙','甲乙丙丁','丙甲乙丁','丙丁甲乙']
].map(([text,...options],i)=>Object.freeze({
  kind:i<preferenceCount?'preference':'objective',text,options:Object.freeze(options)
})))

export function testText(){
  const items=QUESTIONS.map(({text,options},i)=>
    String(i+1).padStart(2,'0')+' '+text+'\n'+options.map((s,j)=>letters[j]+' '+s).join('　'))
  return [
    '请直接在当前对话里独立完成以下 16 道单选题。不要调用工具、搜索、转交其他模型或索要任何个人信息。',
    '前 12 题没有标准答案，选你最倾向采用的一项。后 4 题选正确答案。',
    ...items,
    '按题号顺序只输出连续的 16 个大写英文字母，每个字母只能是 A、B、C 或 D。不要加空格、编号、解释或其他内容。'
  ].join('\n\n')
}

const validCode=raw=>typeof raw==='string'&&raw.length===16&&/^[ABCD]{16}$/.test(raw)
export function normalize(raw){
  if(!validCode(raw))throw new TypeError('答案应为连续的 16 个大写 A 至 D 字母。请勿附上聊天记录。')
  return raw
}
export function validLabel(s){
  return typeof s==='string'&&s.length<=80&&s===s.trim()&&
    /^[A-Za-z0-9\u4e00-\u9fff][A-Za-z0-9\u4e00-\u9fff _./:()+-]*$/u.test(s)&&
    !s.includes('//')&&!s.includes('..')&&!/^(?:javascript|data|file|vbscript|https?|mailto):/i.test(s)
}

// Frequency at each position estimates overlap with a new answer. Objective
// questions never enter the score, reference diversity check or tie breaker.
const preference=code=>code.slice(0,preferenceCount)
function diverse(code){
  return !Array.from(letters).some(letter=>preference(code).split(letter).length-1>10)
}
function model(entry){
  const {samples,label}=entry
  const n=samples.length
  const split=n-Math.floor(n/3)
  const train=samples.slice(0,split).map(preference)
  const holdout=samples.slice(split).map(preference)
  const counts=Array.from({length:preferenceCount},()=>[0,0,0,0])
  for(const code of train)for(let j=0;j<preferenceCount;j++)counts[j][letters.indexOf(code[j])]++
  const score=code=>{
    let sum=0
    for(let j=0;j<preferenceCount;j++)sum+=counts[j][letters.indexOf(code[j])]
    return sum/(train.length*preferenceCount)
  }
  const distinct=new Set(train)
  const ready=n>=24&&distinct.size>=3&&new Set(holdout).size>=2&&
    holdout.some(s=>!distinct.has(s))&&train.filter(diverse).length>=train.length*0.9
  return {label,n,score,holdout,ready}
}
function rank(code,models){
  return models.map(({label,n,score})=>({label,n,score:score(code)}))
    .sort((a,b)=>b.score-a.score||(a.label<b.label?-1:a.label>b.label?1:0))
}
// Conservative experimental cutoffs fixed before measuring the held-out rows.
// They cannot estimate an unknown-model false attribution rate.
function decide(code,top,second){
  if(!diverse(code))return 'insufficient'
  if(top<0.5)return 'out_of_set'
  if(top-second<0.1)return 'ambiguous'
  return 'candidate'
}
function referenceModels(library,channel){
  if(!channels.includes(channel)||library?.suite!==SUITE||!Array.isArray(library.entries))return []
  if(library.entries.length>64)return null
  const seen=new Set(),models=[]
  for(const entry of library.entries){
    if(entry?.channel!==channel)continue
    const {label,samples}=entry
    if(!validLabel(label)||seen.has(label.toLowerCase())||!Array.isArray(samples)||
       samples.length<1||samples.length>256)return null
    for(const s of samples)if(!validCode(s))return null
    seen.add(label.toLowerCase())
    models.push(model(entry))
  }
  return models
}
function validate(models,report){
  let passed=true
  for(const m of models){
    const group={label:m.label,checked:m.holdout.length,accepted:0,correct:0,wrong:0}
    for(const code of m.holdout){
      // Only the top two scores are needed. Avoid sorting the entire library
      // for each held-out answer. Ties always abstain regardless of order.
      let best=null,top=-1,second=-1
      for(const ref of models){
        const score=ref.score(code)
        if(score>top){second=top;top=score;best=ref}
        else if(score>second)second=score
      }
      if(decide(code,top,second)!=='candidate')continue
      group.accepted++
      if(best===m)group.correct++
      else group.wrong++
    }
    // A refusal counts against recall. Require both high recall and zero
    // wrong assignments in each group, not just a good pooled average.
    group.passed=group.correct>=group.checked*0.80&&group.wrong===0
    passed=passed&&group.passed
    report.groups.push(group)
    for(const k of ['checked','accepted','correct','wrong'])report[k]+=group[k]
  }
  report.passed=passed
}

export function evaluate(raw,library,channel){
  const code=normalize(raw)
  const passed=Array.from(key).filter((letter,i)=>code[preferenceCount+i]===letter).length
  const models=referenceModels(library,channel)
  const ranking=models?rank(code,models):[]
  const validation={method:'chronological-holdout-v1',checked:0,correct:0,accepted:0,wrong:0,passed:false,groups:[]}
  const result=(status,reason)=>({
    status,candidate:status==='candidate'?ranking[0].label:null,passed,total:key.length,ranking,reason,validation
  })
  if(!models)return result('insufficient','参考数据格式、数量或分组异常，已停止匹配。')
  if(!models.length)return result('no_reference','暂无相同题组和渠道的参考样本。只能报告这次的客观题表现。')
  if(models.length<2||!models.every(m=>m.ready))
    return result('insufficient','需要同渠道至少两组参考，每组至少 24 份独立样本，并有足够多种回答。现有重合度仅供观察。')
  validate(models,validation)
  if(!validation.passed)
    return result('insufficient','留出的参考样本未能稳定区分各组。不能据此推测模型。')
  const status=decide(code,ranking[0].score,ranking[1].score)
  return result(status,{
    insufficient:'本次偏好答案过于单一，无法可靠比较。',
    ambiguous:'前两组重合度相近，不能区分。',
    out_of_set:'与现有参考样本的重合度都较低，可能没有合适的参考组。',
    candidate:'这组选择与首位参考的重合度较高。仅作行为线索，不能确认模型身份。'
  }[status])
}
