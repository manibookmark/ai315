import {validClaim} from './input.mjs'
import {familyOf,claimedFamily,lineageNote} from './families.mjs'
import {h1ModelFor} from './h1/parse.mjs'

const names={dubias:'Dubias',modeltrace:'ModelTrace'}
const titles={company:'开发商',family:'系列',model:'型号'}
const fmt=s=>s>0&&s<0.0001?'不足 0.01%':s<1&&s>0.9999?'超过 99.99%':(s*100).toFixed(2)+'%'
const valid=s=>Number.isFinite(s)&&s>=0&&s<=1
const keyOf=s=>s.toLowerCase().trim().replace(/[ _]+/g,'-')

// Normalize only known spelling variants and documented agy effort suffixes.
// Never drop dates, preview/mini variants, or mismatched vendor prefixes.
export function modelKey(name){
  let key=keyOf(name).replace(/^openai[/: -]+(?=gpt)/,'').replace(/^anthropic[/: -]+(?=claude)/,'')
    .replace(/^google[/: -]+(?=gemini)/,'').replace(/^xai[/: -]+(?=grok)/,'')
    .replace(/^gpt(?=\d)/,'gpt-').replace(/^grok(?=\d)/,'grok-')
  key=key.replace(/^gemini-(neon|carbon|hydrogen|argon)(?=$|-)/,'gemini-4-$1')
  const effort=/^(gemini-(?:4-(?:neon|carbon|hydrogen|argon)|helium)|claude-(?:sonnet|opus)-5[.-]5|gpt-6\.(?:3-astra|2-sol)|grok-4\.[567])-\(?((?:extra-?high|xhigh|extra|high|medium|low))\)?$/.exec(key)
  if(effort)key=effort[1]
  const c=/^claude-(?:(opus|sonnet|haiku)-(\d+)(?:[.-](\d+))?|(\d+)(?:[.-](\d+))?-(opus|sonnet|haiku))$/.exec(key)
  if(c)key='claude-'+(c[1]||c[6])+'-'+(c[2]||c[4])+((c[3]||c[5])?'.'+(c[3]||c[5]):'')
  if(key==='claude-haiku-4-5-20251001')key='claude-haiku-4.5'
  return key
}

function groupVotes(ranking,level,unknown){
  const sums=new Map()
  for(const row of ranking){
    const group=familyOf(row.label)[level]
    if(!group||!valid(row.score))continue
    sums.set(group,(sums.get(group)||0)+row.score)
  }
  const list=[...sums].sort((a,b)=>b[1]-a[1])
  if(!list.length)return null
  const [name,weight]=list[0]
  const strong=weight>0.5&&weight>unknown&&weight>(list[1]?.[1]||0)
  return {name,weight:Math.min(weight,1),strong,next:list[1]?.[0]||null,second:list[1]?.[1]||0}
}

// Use the same exact-ID and display alias resolution before generation and at scoring.
function labelFor(meta,key){
  return key?meta.models.find(id=>modelKey(id)===key||
    meta.labels?.[id]&&modelKey(meta.labels[id])===key):undefined
}

export function referenceCoverage(meta,claimed=''){
  if(!validClaim(claimed))throw Error('标称型号格式无效。')
  const key=modelKey(claimed)
  const banks=Object.keys(names).filter(id=>labelFor(meta[id],key))
  const status=!key?'unavailable':banks.length?'covered':'not_covered'
  const h1=status==='covered'?h1ModelFor(key):null
  const summary=h1?'可比对数字与短词特征，观察本轮与标称的差异。单次结果不能证明后端身份。':
    {unavailable:'未指定型号，只比较现有候选。',covered:'当前指纹库有同名参考，识别效果仍需验证。',
      not_covered:'当前指纹库暂未收录这个型号。已跳过答题，无需提交样本。'}[status]
  return {status,banks,summary,skipGeneration:status==='not_covered',canExclude:false,...(h1?{h1Model:h1}:{})}
}

export function researchEligible(meta,{claim,candidate,verification,mode}){
  if(mode==='h1'||verification==='excluded')return false
  if(!validClaim(claim)||verification==='not_covered')return false
  if(claim)return referenceCoverage(meta,claim).status==='covered'
  return !!candidate&&Object.values(meta).some(bank=>bank.models.includes(candidate))
}

function inspect(id,result,meta,key){
  const models=meta.models.map(label=>({label,key:modelKey(label),...familyOf(label)}))
  const label=labelFor(meta,key)
  const index=label?result.ranking.findIndex(r=>r.label===label):-1
  const rows=result.ranking
  const openSet=result.unknown!==undefined&&result.unknown!==null
  const raw=result.candidate&&result.candidate===rows[0]?.label?result.candidate:null
  // Closed-set rankers allocate 100% across known models without an abstain gate;
  // require >50% majority so model-level picks cannot contradict >50% family/company sums.
  const candidate=raw&&(openSet||(valid(rows[0]?.score)&&rows[0].score>0.5&&rows[0].score>(rows[1]?.score??0)))?raw:null
  const unknown=result.unknown??0
  return {id,name:names[id],models,label,index,rows,candidate,openSet,unknown,
    company:groupVotes(rows,'company',unknown),family:groupVotes(rows,'family',unknown)}
}

const supports=(bank,level,value)=>bank.models.some(m=>m[level==='model'?'key':level]===value)
function coverageFor(banks,key,expected){
  const coverage={}
  // Without a claimed ID, do not let a small library vote against a family
  // it cannot represent. A broader bank must first give a positive signal.
  const broad=banks.reduce((a,b)=>a.models.length>b.models.length?a:b)
  const anchor={}
  for(const level of ['company','family']){
    anchor[level]=expected[level]||(broad[level]?.strong?broad[level].name:null)
  }
  anchor.model=key||(broad.candidate?modelKey(broad.candidate):null)
  for(const b of banks){
    const c={}
    for(const level of ['company','family','model']){
      c[level]=!anchor[level]||(level==='model'&&key?!!b.label:supports(b,level,anchor[level]))
    }
    if(!key&&(!c.company||!c.family))c.model=false
    const exclude=Object.keys(c).filter(k=>!c[k]).map(k=>titles[k])
    const included=Object.keys(c).filter(k=>c[k]).map(k=>titles[k])
    c.reason=exclude.length?b.name+' 未收录待核对的'+exclude.join('、')+'，'+
      (included.length?'仅参与'+included.join('、')+'判断。':'本轮不参与判断。'):
      b.name+' 覆盖当前比较范围。'
    coverage[b.id]=c
  }
  return coverage
}

function summarize(level,expected,banks,coverage){
  const eligible=banks.filter(b=>coverage[b.id][level])
  const votes=eligible.filter(b=>b[level]?.strong)
  const leads=new Set(votes.map(b=>b[level].name))
  const candidate=leads.size===1?[...leads][0]:null
  const details=eligible.map(b=>{
    const g=b[level]
    if(!g)return b.name+' 没有有效排名。'
    const rivals=g.next?'，其次为 '+g.next+' '+fmt(g.second):''
    const unknown=b.unknown>0?'，未知类别 '+fmt(b.unknown):''
    return b.name+' 中 '+g.name+' 合计 '+fmt(g.weight)+rivals+unknown+(g.strong?'。':'，没有已知'+titles[level]+'过半。')
  })
  if(leads.size>1)details.push('两库领先的'+titles[level]+'不同，保留判断。')
  if(!eligible.length)details.push('没有覆盖该'+titles[level]+'的参考库。')
  const status=!expected?'unavailable':!eligible.length?'not_covered':!candidate?'uncertain':
    candidate===expected?'match':'different'
  const summary={match:'相符',different:'有差异',uncertain:'证据不足',unavailable:'未提供可识别标称',not_covered:'未收录'}[status]
  return {candidate,expected:expected||null,status,summary,reason:details.join(' ')}
}

// Coverage and rank are observations, not a calibrated test of a claimed model.
// These banks share inputs and some reference data. Agreement is not replication.
function auditClaim(claimed,eligible,expected){
  const answer=(status,summary,reason)=>({status,summary,reason,canExclude:false})
  if(!claimed)return answer('unavailable','仅比较作答特征',
    '没有可核对的标称。排名只能说明与库内候选的相似程度，无法确认真实型号或是否已被收录。')
  if(!eligible.length)return answer('not_covered','该型号暂未收录',
    (expected.family?'系列信息可单独查看。':'')+'当前指纹库缺少该型号的直接对照，无法核验。无需重测或提交样本。')
  const missing=eligible.filter(b=>{
    const [top,second]=b.rows
    return b.index<0||!b.candidate||!valid(top?.score)||!valid(b.rows[b.index].score)||
      !valid(b.unknown)||top.score<=b.unknown||second&&(!valid(second.score)||second.score>=top.score)
  })
  if(missing.length)return answer('insufficient','核验依据不足',
    missing.map(b=>b.name).join('、')+' 未能提供明确、可对照的型号候选。拒判或未知权重不能用来排除标称。')
  if(eligible.some(b=>b.index!==0)){
    const conflict=new Set(eligible.map(b=>modelKey(b.candidate))).size>1
    const closedOnly=eligible.every(b=>!b.openSet)
    const lineage=!conflict&&lineageNote(claimed,eligible[0].candidate)
    return answer('retest','建议同条件复测',
      (conflict?'可用参考库给出的首选不同。':closedOnly?'单库闭集首选与标称不同。':'首选与标称不同。')+
      (lineage?'首选与标称存在公开的同基座微调渊源，仅凭整数分布难以区分底模与衍生版。':'')+
      '排名差异不能排除标称。可在同一客户端、同一型号和相同推理档位下开新会话复测。')
  }
  return answer('no_conflict','本轮未见明显不符',
    eligible.map(b=>b.name).join('、')+' 的已接受候选与标称相符。单次行为相似不能确认后台身份。')
}

export function compare(dubias,modeltrace,meta,claimed='',lengths=[]){
  if(!validClaim(claimed))throw Error('标称型号格式无效，请只填产品界面显示的型号。')
  const key=modelKey(claimed)
  const banks=[inspect('dubias',dubias,meta.dubias,key),inspect('modeltrace',modeltrace,meta.modeltrace,key)]
  const exact=banks.find(b=>b.label)?.label
  const expected=exact?familyOf(exact):key?claimedFamily(key):{company:null,family:null}
  const coverage=coverageFor(banks,key,expected)
  const company=summarize('company',expected.company,banks,coverage)
  const family=summarize('family',expected.family,banks,coverage)
  const eligible=banks.filter(b=>coverage[b.id].model)
  const verification=auditClaim(claimed,eligible,expected)
  const votes=eligible.filter(b=>b.candidate)
  const leads=new Set(votes.map(b=>modelKey(b.candidate)))
  const status=leads.size>1?'conflict':!votes.length?'unknown':votes.length>1?'consensus':'single'
  const candidate=leads.size===1&&(!family.candidate||familyOf(votes[0].candidate).family===family.candidate)?votes[0].candidate:null
  const closedSetOnly=eligible.length>0&&eligible.every(b=>!b.openSet)
  const lineage=lineageNote(exact||key,candidate||eligible[0]?.rows[0]?.label)
  const ranks=Object.fromEntries(banks.map(b=>[b.id,b.index+1||null]))
  const complete=eligible.length>0&&eligible.every(b=>b.index>=0&&b.candidate)
  let verdict='uncertain'
  if(!claimed)verdict='unavailable'
  else if(!eligible.length)verdict='not_covered'
  else if(complete&&candidate)verdict=eligible.every(b=>b.index===0)?'match':'different'
  const aligned=candidate&&votes.every(b=>b.index===0)
  const single=eligible.length===1
  const summary={match:single?'单库候选与标称相符':'与标称相符',
    different:single?'单库候选与标称有差异':'与标称有差异',
    uncertain:aligned?'单库候选与标称相符':'暂无法确定',unavailable:'未提供型号',not_covered:'标称型号未收录'}[verdict]
  const details=eligible.map(b=>{
    if(!b.rows.length)return b.name+' 没有有效排名。'
    const [first,second]=b.rows
    const gap=second?'，第二名 '+second.label+' '+fmt(second.score)+'，相差 '+((first.score-second.score)*100).toFixed(2)+' 个百分点':''
    return b.name+' 已知型号首位为 '+first.label+' '+fmt(first.score)+gap+'。'+
      (b.candidate?'':b.name+' 未接受候选。'+(b.unknown?'未知类别权重为 '+fmt(b.unknown)+'。':''))
  })
  if(status==='conflict')details.push('参与比较的库给出了不同候选。')
  if(!eligible.length)details.push('没有收录该型号的参考库，不核对具体版本。')
  const rankInfo=eligible.filter(b=>b.index>=0).map(b=>b.name+' 第 '+(b.index+1)+' 名（'+fmt(b.rows[b.index].score)+'）')
  const note={unavailable:closedSetOnly?'标称型号缺失，当前候选仅来自闭集参考库（不含库外未知类别），仅描述与已收录型号的相对接近程度。':'标称型号缺失，仅描述本轮特征。',
    not_covered:'没有可用的同型号对照，不能判断版本差异。',
    uncertain:status==='single'&&eligible.length>1?'只有一个库给出候选，另一个覆盖该型号但未接受候选，未获得两库共同确认。':'现有排名不足以确定具体型号。',
    match:(closedSetOnly?'本轮单库闭集首选与标称相符，闭集排名未排除库外型号，':'本轮候选与标称型号相符，')+'不能证明后台身份。',
    different:(family.status==='match'?'系列相符，但具体型号排名有差异。':lineage?'候选与标称属于同基座微调衍生关系。':'候选与标称不同。')+'单次差异不能证明换模或降级。'}[verdict]
  const why=(rankInfo.length?'标称型号在 '+rankInfo.join('、')+'。':'')+note
  const basis=[
    (lengths.length?'三组有效整数各有 '+lengths.join('、')+' 个。':'')+'比较整数出现频率、区间、末位数字和前后位置。16 道辅助题、客户端名称和模型自述均不参与指纹评分。',
    '先在各库内分别汇总同一开发商、系列的所有型号权重。AI315 仅采用超过 50% 的组作为倾向，保留未知权重。闭集库的具体型号同样需超过 50% 且与系列倾向一致才作为候选。',
    '仅比较覆盖该层级的库。标称用于筛选可用对照和核对名次，不改变任何原始分数。两库部分同源，权重不相加，也不是身份概率。',
    '参考样本与实际客户端、推理档位和上下文可能不同。出现差异时，在相同设置下另开独立会话复测。'
  ]
  if(closedSetOnly){
    basis.push('本轮型号层级仅由闭集参考库（Dubias）覆盖。其权重只在库内已收录型号之间分配（总和恒为 100%），没有库外未知类别，不能凭高权重断言真实身份或排除未收录型号。')
  }
  if(lineage)basis.push(lineage)
  if(family.candidate==='Gemini'||family.expected==='Gemini'){
    basis.push('本版 Dubias 中 Neon 与 Helium 各有 144 份参考回答。Neon 来自 OpenRouter 接入的 Vertex 和 AI Studio，Helium 来自 OpenRouter 接入的 AI Studio。它们都没有直接覆盖 Antigravity 的原生对话环境。')
  }
  // Keep claim.status available for existing ranking displays and saved comparisons.
  return {verification,company,family,status,candidate,closedSetOnly,lineage,reason:details.join(' '),claim:{input:claimed,status:verdict,ranks,summary,reason:why},coverage,basis}
}
