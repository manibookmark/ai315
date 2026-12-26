import {H1_SUITE,H1_CERTIFIED,H1_WORD_COUNT,H1_MIN_VALID_WORDS,H1_INT_EXPECTED,H1_MIN_VALID_INTS} from './questions.mjs'
import {VERSION_EXACT,VERSION_LENGTH,MIN_VERSION_WORDS,PAIR_LENGTH,MIN_PAIR_WORDS,versionLabel} from './version-bank.mjs'

const secretPattern=/(?:\/\/|\.\.|^(?:javascript|data|file|https?|mailto):|(?:^|\W)(?:sk-|gh[pousr]_|github_pat_|bearer |AIza|AKIA|secret|api[_-]?key))/i

export function h1ModelFor(normalizedKey){
  return H1_CERTIFIED.includes(normalizedKey)?normalizedKey:null
}

export function isH1Text(raw){
  if(typeof raw!=='string'||raw.length<180||raw.length>36000)return false
  return /(?:^|\n)\s*W\s*[:：]/i.test(raw)||(/\b1\s*=\s*[^\s|;]+/.test(raw)&&/\b64\s*=\s*[^\s|;]+/.test(raw))
}

export function isModelLikeSequence(numbers){
  if(!Array.isArray(numbers)||numbers.length<H1_MIN_VALID_INTS)return false
  const n=numbers.length
  const m=numbers.reduce((s,x)=>s+x,0)/n
  const variance=numbers.reduce((s,x)=>s+(x-m)**2,0)/n
  if(variance<100)return false
  let cov1=0,smallSteps=0,closePairs=0,totalPairs=0
  for(let i=1;i<n;i++){
    cov1+=(numbers[i]-m)*(numbers[i-1]-m)
    if(Math.abs(numbers[i]-numbers[i-1])<=20)smallSteps++
  }
  for(let lag=1;lag<=3;lag++){
    for(let i=lag;i<n;i++){
      if(Math.abs(numbers[i]-numbers[i-lag])<=20)closePairs++
      totalPairs++
    }
  }
  const autocorr=cov1/((n-1)*variance)
  const smallShare=smallSteps/(n-1)
  const nearbyShare=closePairs/totalPairs
  return autocorr<=-0.20||smallShare<=0.065||nearbyShare<=0.085
}

function decodeWordRange(rawText,offset,size){
  const out=Array(size).fill(null)
  const seen=new Set()
  const cleaned=String(rawText)
    .normalize('NFKC')
    .replace(/```[a-z]*\r?\n?/gi,'')
    .replace(/[*`]/g,'')
    .replace(/^\s*W\s*[:：]\s*/im,'')
    .trim()
  for(const seg of cleaned.split(/[|;\r\n]+|[ ,]+(?=\d{1,2}\s*[=:])/)){
    const m=/^(\d{1,2})\s*[=:]\s*(.+)$/.exec(seg.trim())
    if(!m)continue
    const i=Number(m[1])-1-offset
    if(i<0||i>=size)continue
    let v=m[2].trim().replace(/_/g,' ').replace(/\s+/g,' ').replace(/[。.,，]$/,'').replace(/^[“"「']|[”"」']$/g,'').toLowerCase()
    if(!v||secretPattern.test(v)||!/^[\p{L}][\p{L} .’'-]{0,28}$/u.test(v))continue
    if(seen.has(i)&&out[i]!==v)v=null
    out[i]=v
    seen.add(i)
  }
  // Some clients emit an ordered list without any item numbers. Require a
  // complete supported length and no numbered fragments before slicing it.
  // Do not repair a shortened list by shifting every subsequent position.
  if(seen.size===0){
    const pipes=cleaned.split(/[|;]/).map(s=>s.trim().replace(/_/g,' ').replace(/\s+/g,' ').replace(/[。.,，]$/,'').replace(/^[“"「']|[”"」']$/g,'').toLowerCase())
    const complete=pipes.length===H1_WORD_COUNT+VERSION_LENGTH+PAIR_LENGTH||
      offset<=H1_WORD_COUNT&&pipes.length===H1_WORD_COUNT+VERSION_LENGTH||
      offset===0&&pipes.length===H1_WORD_COUNT
    if(complete&&pipes.every(v=>v&&!secretPattern.test(v)&&/^[\p{L}\d][\p{L}\d .’'-]{0,28}$/u.test(v))){
      return pipes.slice(offset,offset+size)
    }
  }
  return out
}

export function decodeWords64(rawText){
  return decodeWordRange(rawText,0,H1_WORD_COUNT)
}

function extractNumbers(numPart){
  if(typeof numPart!=='string'||numPart.length>12000)return []
  const tokens=numPart.match(/\d+/g)||[]
  if(tokens.length>1024)return null
  return tokens.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=355)
}

export function parseH1Text(rawText,claimed=''){
  if(typeof rawText!=='string'||rawText.length<180||rawText.length>36000)
    throw Error('H1 答卷长度异常，请确认包含短词与单组整数。')
  if(secretPattern.test(rawText))throw Error('H1 答卷包含非法网址或敏感字段，已拒绝读取。')
  const clean=rawText
    .replace(/^\uFEFF/,'')
    .replace(/```[a-z]*\r?\n?/gi,'')
    .replace(/```/g,'')
    .replace(/\r?\n\s*END\s*$/i,'')
    .trim()
  const nMatch=/(?:^|\r?\n)\s*N\s*[:：]\s*([\s\S]+)$/i.exec(clean)
  let wordPart=clean,numPart=''
  if(nMatch){
    wordPart=clean.slice(0,nMatch.index)
    numPart=nMatch[1].trim()
  }else{
    const lines=clean.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
    const numLines=lines.filter(l=>!/\d\s*=/.test(l)&&(l.match(/\d+/g)||[]).length>=30)
    const wordLines=lines.filter(l=>!numLines.includes(l))
    wordPart=wordLines.join('\n')
    numPart=numLines.join(' ')
  }
  const words=decodeWords64(wordPart)
  const validWords=words.filter(Boolean).length
  if(validWords<H1_MIN_VALID_WORDS)throw Error(`H1 短词部分不足（仅识别 ${validWords}/${H1_WORD_COUNT} 题），请检查格式。`)
  const nums=extractNumbers(numPart)
  if(!nums||nums.length<H1_MIN_VALID_INTS)throw Error('H1 整数部分过短或超长，需约 311 个 1 到 355 的整数。')
  const extra=claimed?null:decodeWordRange(wordPart,H1_WORD_COUNT,VERSION_LENGTH)
  const extension=extra&&extra.filter(Boolean).length>=MIN_VERSION_WORDS?{versionWords:extra}:{}
  if(extension.versionWords){
    const pair=decodeWordRange(wordPart,H1_WORD_COUNT+VERSION_LENGTH,PAIR_LENGTH)
    if(pair.filter(Boolean).length>=MIN_PAIR_WORDS)extension.pairWords=pair
  }
  return {mode:'h1',words,validWords,...extension,numbers:nums.slice(0,H1_INT_EXPECTED),rawNumCount:nums.length,claimed}
}

export function parseH1Fragment(hash){
  if(typeof hash!=='string'||!hash.startsWith('#H1-')||hash.length>18000)return null
  let body
  try{body=decodeURIComponent(hash.slice(4))}catch{return null}
  const parts=body.split('~')
  let claimed='',wordSeg='',numSeg=''
  if(parts.length===3){
    claimed=parts[0].trim()
    wordSeg=parts[1]
    numSeg=parts[2]
  }else if(parts.length===2){
    wordSeg=parts[0]
    numSeg=parts[1]
  }else return null
  if(!/^[0-9,]+$/.test(numSeg.trim()))return null
  try{
    return parseH1Text(`W: ${wordSeg}\nN: ${numSeg}`,claimed)
  }catch{return null}
}

// A bank's unknown bucket is not positive evidence for Grok. Keep the
// family-level signal separate from any model-level nomination.
function interpretH1(byModel){
  const rows=H1_CERTIFIED.map(id=>byModel[id])
  const families=new Map()
  const possible=[]
  for(const row of rows){
    const {channelA:a,channelB:b}=row
    const familyLead=a.familyProb>0.5
    if(!familyLead&&row.family==='Grok')continue
    if(familyLead||(a.status==='within'&&!b.coreExcluded))families.set(row.family,row)
    if(a.status!=='excluded'&&b.status!=='excluded')possible.push(row)
  }
  const family=families.size===1?[...families.values()][0]:null
  const conflict=families.size>1||possible.some(row=>family&&row.family!==family.family)
  const sole=possible.length===1?possible[0]:null
  // Some calibrated acceptance bounds extend below zero. Merely clearing
  // those bounds cannot establish a positive preference over a sibling.
  const lead=!conflict&&family&&sole&&sole.channelA.status==='within'&&
    sole.channelB.status==='within'&&sole.channelB.siblingLLR>Math.abs(sole.channelB.thresholds.llrReject)
    ?sole:null
  return {family:conflict?null:family,lead,conflict,possible:possible.length}
}

function groupFinding(row,expected,level){
  const candidate=row?.[level]??null
  const target=expected?.[level]??null
  const status=!candidate?'unavailable':!target?'uncertain':candidate===target?'match':'different'
  return {
    candidate,expected:target,status,
    summary:{unavailable:'证据不足',uncertain:'参考倾向',match:'倾向相符',different:'存在差异'}[status],
    reason:candidate?`本轮作答呈现 ${row.family} 系列的部分特征。`:'本轮缺少一致的系列线索。'
  }
}

function versionLimit(lead,numeric){
  if(!lead)return null
  const id=lead.channelB.modelId
  const tops=[numeric.mtRanking?.[0]?.label,numeric.dubRanking?.[0]?.label]
  // ModelTrace has no specific version for either family. Dubias can rank
  // a sibling first even on known holdouts. In that case require a clear
  // lexical preference too (1.5x geometric mean likelihood, not confidence).
  if(lead.family==='Gemini'||lead.family==='Grok'){
    const strongSiblingPreference=tops[1]?.startsWith(lead.family.toLowerCase()+'-')&&
      lead.channelB.siblingLLR>=Math.log(1.5)
    if(tops[1]&&tops[1]!==id&&!strongSiblingPreference){
      return ['version_conflict',`仅有 ${lead.family} 系列线索`,
        '数字和短词指向不同型号，无法确定具体版本。']
    }
    return null
  }
  if(lead.family!=='GPT')return null
  // The H1 word bank compares only one Astra against Sol and Luna, never
  // against another Astra. Even identical numeric ranks can confuse versions.
  if(id==='gpt-6.3-astra'&&tops.every(x=>/^gpt-6(?:\.[23])?-astra$/.test(x))){
    return ['astra_versions_overlap','本轮更接近 GPT Astra，版本未确定',
      '这份短卷无法可靠区分 GPT-6 Astra、6.2 Astra 和 6.3 Astra。']
  }
  if(id==='gpt-6.3-astra'||!tops.includes(id)){
    return ['gpt_version_conflict','仅有 GPT 系列线索',
      '数字和短词未能共同确定具体版本。']
  }
  return null
}

// A shared numeric preference is useful context for unprofiled versions,
// but is still a single kind of evidence. Never expose it as a candidate.
function gptNumericHint({mtRanking,dubRanking}){
  const first=mtRanking?.[0],second=dubRanking?.[0]
  if(!(first?.score>0.5&&second?.score>0.5&&first.label===second.label))return ''
  const label=new Map([
    ['gpt-6.1-terra','GPT-6.1 Terra'],['gpt-5.6-terra','GPT-5.6 Terra'],
    ['gpt-6-luna','GPT-6 Luna'],['gpt-5.6-luna','GPT-5.6 Luna']
  ]).get(first.label)
  return label?`数字分布在两个参考库中都更接近 ${label}，仅凭数字无法确认型号。`:''
}

export function formatH1Outcome(scored,claimedInput='',normalizeKey=s=>s){
  const rawClaim=claimedInput.trim()
  const target=rawClaim?h1ModelFor(normalizeKey(rawClaim)):null
  const expected=target?scored.byModel[target]:null
  const reasons=[],reasonTexts=[]
  const note=(code,text)=>{reasons.push(code);reasonTexts.push(text)}
  const retest='请保持客户端、线路、型号和推理档位不变，新开空白会话复测。'
  const scope='单轮作答无法确认后端身份、是否换模或订阅表现是否下降。'

  function result(status,summary,reason,group=null,model=null){
    const activeTarget=target||model
    const entry=activeTarget?scored.byModel[activeTarget]:null
    const claimStatus=status==='not_covered'?'not_covered':!target?'unavailable':
      status==='no_conflict'?'match':status==='suspected_deviation'?'different':'uncertain'
    return {
      suite:H1_SUITE,mode:'h1',
      verification:{status,summary,reason,canExclude:false},
      company:groupFinding(group,expected,'company'),
      family:groupFinding(group,expected,'family'),
      candidate:model,
      claim:{input:rawClaim,status:claimStatus,ranks:{},summary,reason},
      basis:[
        `本轮识别出 ${scored.validWords+(scored.version?.valid??0)+(scored.version?.pairValid??0)}/${H1_WORD_COUNT+(scored.version?VERSION_LENGTH:0)+(scored.version?.pairValid?PAIR_LENGTH:0)} 道短词和 ${scored.numCount} 个评分整数。`,
        '数字分布用于比较系列或代际，短词用于比较作答习惯。各项权重仅描述参考库内的相对位置。',
        scope
      ],
      // Retain the original scores so changing or clearing a claim in the
      // browser is equivalent to formatting a fresh result from the same turn.
      h1:{...scored,activeTarget,channelA:entry?.channelA??null,channelB:entry?.channelB??null,reasons,reasonTexts}
    }
  }

  if(!scored.numeric.modelLike){
    note('numeric_non_model_pattern','数字排列不满足本次比对的采样条件。')
    return result('invalid_sample','本轮样本无效',reasonTexts[0]+'无法据此判断型号。'+retest)
  }
  if(rawClaim&&!target){
    return result('not_covered','该型号暂无短卷参考','当前短卷缺少该型号的直接对照。可查阅通用题组的覆盖范围。')
  }
  if(scored.numeric.dubRanking?.length===0){
    note('reference_unavailable','数字参考库未能完成评分。')
    return result('insufficient','参考结果不完整',reasonTexts[0]+'本轮无法核对型号。')
  }

  const {family,lead:proposed,conflict,possible}=interpretH1(scored.byModel)
  // Never fall back to the two-model lexical comparison after the broader
  // comparison abstains. The two banks share the first 64 questions.
  if(!rawClaim&&scored.version&&family?.family==='GPT'&&!conflict){
    if(scored.byModel['grok-4.7']?.channelB.status==='within'){
      note('family_conflict','短词更接近 Grok，但数字分布不支持这一判断。')
      return result('retest','系列线索有冲突',reasonTexts[0]+retest)
    }
    const {model,reason}=scored.version
    if(reason==='match'&&VERSION_EXACT.includes(model)){
      const detail=scored.version.pairEvidence?'数字分布接近 6.1 Sol 和 6 Astra，短词组合更接近其中这一款。':
        scored.version.solNearTie?'短词更接近 6.2 Sol。两套数字参考都将它排在前两位，至少一套的首选与次选接近。':
        scored.version.numericAgreement
        ?'两套参考库对同一组数字的首选一致，短词也支持这一候选。'
        :'数字分布支持 GPT 系列，短词在同系列候选中有较明显的倾向。'
      return result('no_conflict',`本轮行为更接近 ${versionLabel(model)}`,
        detail+scope,family,model)
    }
    if(reason==='earlier_pair'||reason==='astra_pair'){
      const pair=reason==='earlier_pair'?'GPT-6.1 Sol 和 GPT-6 Astra':'GPT-6.3 Astra 和 GPT-6.2 Astra'
      note('version_'+reason,`本轮作答与 ${pair} 的特征相近，无法区分两者。`)
      return result('retest',`本轮接近 ${pair}`,reasonTexts[0]+retest,family)
    }
    const text=gptNumericHint(scored.numeric)||(reason==='numeric_conflict'?'数字与短词的版本线索不一致。':
      reason==='close'?'多个 GPT 型号的作答习惯相近。':'本轮特征不足以区分具体版本。')
    note('version_'+reason,text)
    return result('retest','本轮更接近 GPT 系列，版本未确定',text+retest,family)
  }
  const limit=versionLimit(proposed,scored.numeric)
  const lead=limit?null:proposed
  if(limit&&(!expected||expected.family===family.family)){
    const [code,summary,reason]=limit
    const explanation=(!expected&&family.family==='GPT'&&gptNumericHint(scored.numeric))||reason
    note(code,explanation)
    return result('retest',summary,explanation+scope,family)
  }
  if(!target){
    if(lead){
      const {modelId,display}=lead.channelB
      return result('no_conflict',`本轮行为更接近 ${display}`,
        '数字和短词特征共同支持这一候选，比较范围限于短卷参考库。'+scope,family,modelId)
    }
    // A conflicting Grok version signal can veto an unsupported family
    // attribution. Relative word preference alone never nominates Grok.
    const g=scored.byModel['grok-4.7']?.channelB
    const weakForeign=family&&family.family!=='Grok'&&g?.coreExcluded&&
      g.siblingLLR>=g.thresholds.llrBorder&&!Object.values(scored.byModel).some(row=>
        row.family===family.family&&!row.channelB.coreExcluded)
    // A numeric-only family can win even when Grok passes both word
    // checks. A failed numeric gate leaves that disagreement unresolved.
    if(family&&family.family!=='Grok'&&g?.status==='within'){
      note('family_conflict','短词更接近 Grok，但数字分布不支持这一判断。')
      return result('retest','系列线索有冲突',reasonTexts[0]+retest)
    }
    if(conflict||weakForeign){
      note('family_conflict','参考结果指向不同系列，暂无法判断来源。')
      return result('retest','系列线索有冲突',reasonTexts[0]+retest)
    }
    if(family){
      const ref=scored.numeric.dubRanking?.[0]
      if(family.family==='Grok'&&['grok-4.6','grok-4.5'].includes(ref?.label)&&ref.score>0.5&&
          g?.sibExcluded&&g.closestSibling===ref.label&&g.siblingLLR < -Math.abs(g.thresholds.llrReject)){
        note('comparison_only',`数字分布和部分短词更接近 Grok ${ref.label.slice(5)}。该版本仅作对照，具体型号未确定。`)
        return result('retest','本轮更接近 Grok 系列',reasonTexts[0],family)
      }
      const hint=family.family==='GPT'&&gptNumericHint(scored.numeric)
      note('family_only',hint||`本轮有 ${family.family} 系列的线索，具体型号证据不足。`)
      return result('retest','仅有系列线索',reasonTexts[0]+retest,family)
    }
    note('no_clear_candidate',possible?'部分特征接近参考边界，未形成明确倾向。':'现有参考范围内缺少相互支持的特征。')
    return result('insufficient','暂时无法判断型号',reasonTexts[0]+scope)
  }

  const {channelA:a,channelB:b}=expected
  // The open-set weight used for Grok can also be high for Gemini. A weak
  // Dubias score on its own is common on genuine Grok samples. When the
  // exact foreign model is unclear, require a positive lexical core match
  // for the same numeric majority family AND a failed Grok core.
  const otherFamily=expected.family==='Grok'&&family&&family.company!==expected.company&&
    a.familyProb<0.5&&b.status==='excluded'&&Object.values(scored.byModel).some(row=>
      row.family===family.family&&row.channelA.familyProb>0.5&&row.channelA.status==='within'&&
      (row===lead||(b.coreExcluded&&!row.channelB.coreExcluded&&
        row.channelB.coreLoss<=row.channelB.thresholds.coreBorder)))
  const numericDiff=a.status==='excluded'
  const siblingLead=b.sibExcluded&&b.siblingLLR < -Math.abs(b.thresholds.llrReject)
  const lexicalDiff=b.coreExcluded||siblingLead
  if(otherFamily)note('alternative_family_match',`数字分布和短词特征共同指向 ${family.family} 系列，与标称的 Grok 系列有差异。`)
  else if(numericDiff)note('numeric_tier_mismatch','数字分布偏离标称参考范围。')
  if(b.coreExcluded)note('lexical_open_set_mismatch','常用短词与标称样本有差异。')
  if(b.sibExcluded&&!otherFamily)note('lexical_sibling_downgrade',siblingLead
    ?'区分同系列型号的词汇更偏向另一组参考样本。'
    :'同系列型号间的词汇差异不足以判定具体版本。')
  if(conflict){
    note('family_conflict','参考结果指向不同系列。')
    return result('retest','系列线索有冲突',reasonTexts.join('')+retest)
  }
  if(lead===expected){
    return result('no_conflict','本轮未见明显偏离',
      '本轮数字和短词特征均在标称参考范围内。'+scope,family,target)
  }
  // Grok's core and version-specific words can disagree. Without a positive
  // alternative, a strong preference for the claimed version vetoes an alert.
  // Relative preference alone cannot confirm the claimed model either.
  if(expected.family==='Grok'&&!lead&&b.coreExcluded&&b.siblingLLR>=b.thresholds.llrBorder){
    note('grok_version_conflict','区分版本的短词更接近标称型号，与其他特征不一致。')
    return result('retest','版本线索有冲突，建议复测',reasonTexts.join('')+retest)
  }

  // A single out-of-range feature is a reason to repeat the measurement.
  // A sibling hint needs positive support from that sibling's own profile.
  // Older Grok profiles are comparison-only. Their relative advantage is
  // meaningful with positive family evidence and either a poor 4.7 core
  // fit or a consistent preference across the discriminative questions.
  // Never turn this into a nomination for an uncertified sibling.
  const olderGrok=target==='grok-4.7'&&family?.family==='Grok'&&a.familyProb>0.5&&
    (b.coreExcluded||b.siblingConsistent===true)&&['grok-4.6','grok-4.5'].includes(b.closestSibling)
  const siblingMatch=siblingLead&&a.status==='within'&&(olderGrok||
    (lead?.family===expected.family&&lead.channelB.modelId===b.closestSibling))
  if(otherFamily||(numericDiff&&lexicalDiff)||siblingMatch){
    const hint=lead?`本轮行为更接近 ${lead.channelB.display}。`:''
    return result('suspected_deviation',siblingMatch?'同系列型号特征有差异':'两类特征均偏离标称',
      reasonTexts.join('')+hint+scope+retest,family,lead?.channelB.modelId??null)
  }
  if(!reasons.length){
    note('inconclusive',possible>1?'多款参考型号都与本轮作答相近。':'部分特征处于边界，具体型号证据不足。')
  }
  return result('retest','型号证据不足，建议复测',reasonTexts.join('')+scope+retest,family)
}
