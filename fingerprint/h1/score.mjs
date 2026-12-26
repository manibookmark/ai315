import profiles from './profiles.json' with {type:'json'}
import versions from './version-profiles.json' with {type:'json'}
import {versionResult} from './version-score.mjs'
import {PAIR_LENGTH,MIN_PAIR_WORDS,EARLIER_PAIR} from './version-bank.mjs'
import {separatePair} from './pair-score.mjs'
import pairTerms from './pair-terms.json' with {type:'json'}
import {analyzeGlobalOutputs} from '../modeltrace/fingerprint-core.js'
import mtBank from '../modeltrace/unified_bank.json' with {type:'json'}
import detectorBytes from '../dubias/upstream/shared_detector.bin'
import {decodeDetector} from '../dubias/upstream/detector-codec.ts'
import {rankSharedNumbers,calibrateRanking} from '../dubias/upstream/shared-detector.ts'
import {H1_INT_EXPECTED,H1_CERTIFIED} from './questions.mjs'
import {isModelLikeSequence,formatH1Outcome,h1ModelFor} from './parse.mjs'
import {modelKey} from '../compare.mjs'
import {validClaim} from '../input.mjs'

const round6=x=>Math.round(x*1e6)/1e6
const minAnchorValid=16
let dubDetector

function scoreNumericUniversal(numbers){
  const scored=numbers.slice(0,H1_INT_EXPECTED)
  if(!isModelLikeSequence(scored)){
    return {
      modelLike:false,
      mtClaude55:0,dubClaude55:0,claude55Tier:0,mtClaude:0,dubClaude:0,
      mtGpt6x:0,dubGpt6x:0,gpt6Tier:0,mtGpt:0,dubGpt:0,
      mtUnknown:1,mtNonGptClaude:0,
      dubGemini4:0,dubGemini:0,dubGrok:0,
      mtTop:null,mtAccepted:null,dubTop:null,
      mtRanking:[],dubRanking:[]
    }
  }
  const mt=analyzeGlobalOutputs([{text:scored.join(','),expected_count:H1_INT_EXPECTED}],mtBank)
  let dub=[]
  try{
    dubDetector??=decodeDetector(detectorBytes)
    const rawDub=rankSharedNumbers([scored],dubDetector)
    const probDub=calibrateRanking(rawDub,dubDetector)
    dub=dubDetector.model_ids.map((id,i)=>({id,prob:probDub[i]})).sort((a,b)=>b.prob-a.prob)
  }catch{dub=[]}

  const mtClaude=mt.family_probabilities.find(f=>f.family==='claude')?.probability??0
  const mtGpt=mt.family_probabilities.find(f=>f.family==='gpt')?.probability??0
  const mtClaude55=mt.results
    .filter(m=>m.model==='claude-opus-5-5'||m.model==='claude-sonnet-5-5')
    .reduce((s,m)=>s+m.probability,0)
  const mtGpt6x=mt.results
    .filter(m=>m.model.startsWith('gpt-6'))
    .reduce((s,m)=>s+m.probability,0)
  const dubClaude=dub.filter(x=>x.id.startsWith('claude-')).reduce((s,x)=>s+x.prob,0)
  const dubClaude55=dub.filter(x=>x.id==='claude-opus-5.5'||x.id==='claude-sonnet-5.5').reduce((s,x)=>s+x.prob,0)
  const dubGemini=dub.filter(x=>x.id.startsWith('gemini-')).reduce((s,x)=>s+x.prob,0)
  const dubGemini4=dub.filter(x=>/^gemini-(?:4-|helium)/.test(x.id)).reduce((s,x)=>s+x.prob,0)
  const dubGpt=dub.filter(x=>x.id.startsWith('gpt-')).reduce((s,x)=>s+x.prob,0)
  const dubGpt6x=dub.filter(x=>x.id.startsWith('gpt-6')).reduce((s,x)=>s+x.prob,0)
  const dubGrok=dub.filter(x=>x.id.startsWith('grok-')).reduce((s,x)=>s+x.prob,0)

  return {
    modelLike:true,
    mtClaude55:round6(mtClaude55),
    dubClaude55:round6(dubClaude55),
    claude55Tier:round6(Math.max(mtClaude55,dubClaude55)),
    mtClaude:round6(mtClaude),
    dubClaude:round6(dubClaude),
    mtGpt6x:round6(mtGpt6x),
    dubGpt6x:round6(dubGpt6x),
    gpt6Tier:round6(Math.max(mtGpt6x,dubGpt6x)),
    mtGpt:round6(mtGpt),
    dubGpt:round6(dubGpt),
    mtUnknown:round6(mt.unknown_probability),
    mtNonGptClaude:round6(mt.unknown_probability),
    dubGemini4:round6(dubGemini4),
    dubGemini:round6(dubGemini),
    dubGrok:round6(dubGrok),
    mtTop:mt.prediction,
    mtAccepted:mt.accepted_model,
    dubTop:dub[0]?.id??null,
    mtRanking:mt.results.slice(0,5).map(r=>({label:r.model,score:round6(r.probability)})),
    dubRanking:dub.slice(0,5).map(r=>({label:r.id,score:round6(r.prob)}))
  }
}

function buildChannelAView(num,m){
  const {metric,label,source,hardReject,border}=m.channelAGate
  const isDubias=source.startsWith('Dubias')
  const isGrok=m.family==='Grok'
  const targetTierProb=num[metric]??0
  const familyProb=m.family==='Gemini'?num.dubGemini
    :isGrok?num.dubGrok
    :m.family==='GPT'?round6(Math.max(num.mtGpt,num.dubGpt??0))
    :round6(Math.max(num.mtClaude,num.dubClaude??0))
  const status=!num.modelLike||targetTierProb<hardReject?'excluded'
    :targetTierProb<border?'border'
    :'within'
  const useDubRanking=isDubias||(isGrok&&status!=='excluded')||
    (m.family==='GPT'&&(num.dubGpt6x??0)>(num.mtGpt6x??0))||
    (m.family==='Claude'&&(num.dubClaude55??0)>(num.mtClaude55??0))
  return {
    valid:true,
    status,
    source,
    sourceKey:useDubRanking?'dubias':'modeltrace',
    label,
    familyLabel:isGrok?'Grok 全系参考 (Dubias)':`${m.family} 全系合计`,
    nonModelPattern:!num.modelLike,
    targetTierProb,
    familyProb,
    claudeProb:num.mtClaude,
    unknownProb:useDubRanking||isGrok?null:num.mtUnknown,
    topModel:useDubRanking?num.dubTop:num.mtTop,
    acceptedModel:num.mtAccepted,
    ranking:useDubRanking?num.dubRanking:num.mtRanking,
    thresholds:{hardReject,border}
  }
}

function scoreChannelBForModel(words,modelId){
  const m=profiles.models[modelId]
  const lp=(bank,q,w)=>{
    const cell=bank[q]
    return Object.hasOwn(cell.hits,w)?cell.hits[w]:cell.miss
  }

  let bestCore=Infinity
  for(const bank of m.banks){
    let sum=0,valid=0
    for(const q of m.gate.coreAnchors){
      if(words[q]==null)continue
      sum+=-lp(bank,q,words[q])
      valid++
    }
    if(valid<minAnchorValid)throw Error('H1 核心锚点有效题数不足，请检查 1 至 64 题是否完整。')
    bestCore=Math.min(bestCore,sum/valid)
  }

  const maxAvgLL=(banks,anchors,minimum=minAnchorValid)=>{
    let best=-Infinity
    for(const bank of banks){
      let sum=0,valid=0
      for(const q of anchors){
        if(words[q]==null)continue
        sum+=lp(bank,q,words[q])
        valid++
      }
      if(valid>=minimum)best=Math.max(best,sum/valid)
    }
    return best
  }

  const discrim=m.gate.discrimAnchors
  const ownLL=maxAvgLL(m.banks,discrim)
  let bestSibLL=-Infinity,closestSibling=m.siblingIds[0]
  for(const sId of m.siblingIds){
    const sLL=maxAvgLL(profiles.models[sId].banks,discrim)
    if(sLL>bestSibLL){
      bestSibLL=sLL
      closestSibling=sId
    }
  }

  const siblingLLR=ownLL-bestSibLL
  if(!Number.isFinite(bestCore)||!Number.isFinite(siblingLLR))
    throw Error('H1 词汇锚点有效题数不足。')

  const g=m.gate
  const coreLoss=round6(bestCore)
  const llr=round6(siblingLLR)
  const coreExcluded=coreLoss>g.coreRejectThreshold
  const sibExcluded=llr<g.llrRejectThreshold
  const coreBorder=!coreExcluded&&coreLoss>g.coreBorderThreshold
  const sibBorder=!sibExcluded&&llr<g.llrBorderThreshold
  const status=(coreExcluded||sibExcluded)?'excluded':(coreBorder||sibBorder)?'border':'within'

  // Core anchors are deliberately stable across versions. For a comparison-
  // only Grok sibling, also check that the same alternative beats 4.7 in
  // both disjoint halves of the ranked discriminative anchors. These are
  // consistency checks on one lexical channel, not independent samples.
  const siblingConsistent=modelId==='grok-4.7'&&llr < -Math.abs(g.llrRejectThreshold)&&
    [0,1].every(parity=>{
      const half=discrim.filter((_,i)=>i%2===parity)
      const minimum=Math.ceil(minAnchorValid/2)
      const own=maxAvgLL(m.banks,half,minimum)
      const other=maxAvgLL(profiles.models[closestSibling].banks,half,minimum)
      return Number.isFinite(own)&&Number.isFinite(other)&&other>own
    })
  return {
    modelId,
    display:m.display,
    closestSibling,
    status,
    coreExcluded,
    sibExcluded,
    ...(modelId==='grok-4.7'?{siblingConsistent}:{}),
    coreLoss,
    siblingLLR:llr,
    thresholds:{
      coreBorder:g.coreBorderThreshold,
      coreReject:g.coreRejectThreshold,
      llrBorder:g.llrBorderThreshold,
      llrReject:g.llrRejectThreshold
    }
  }
}

export function identifyH1({words,validWords,versionWords,pairWords,numbers,claimed='',channel='agent'}){
  if(!validClaim(claimed)||!['agent','chat'].includes(channel))
    throw Error('请输入有效的标称型号及对话渠道。')
  const numeric=scoreNumericUniversal(numbers)
  const byModel=Object.fromEntries(H1_CERTIFIED.map(id=>{
    const m=profiles.models[id]
    return [id,{
      company:m.company,
      family:m.family,
      channelA:buildChannelAView(numeric,m),
      channelB:scoreChannelBForModel(words,id)
    }]
  }))

  const normClaim=claimed?modelKey(claimed):''
  const rankOf=id=>{
    const e=byModel[id]
    const nonExcl=(e.channelA.status!=='excluded'?2:0)+(e.channelB.status!=='excluded'?1:0)
    const withinCnt=(e.channelA.status==='within'?1:0)+(e.channelB.status==='within'?1:0)
    return {nonExcl,withinCnt,llr:e.channelB.siblingLLR}
  }
  const bestCandidate=[...H1_CERTIFIED].sort((a,b)=>{
    const ra=rankOf(a),rb=rankOf(b)
    if(rb.nonExcl!==ra.nonExcl)return rb.nonExcl-ra.nonExcl
    if(rb.withinCnt!==ra.withinCnt)return rb.withinCnt-ra.withinCnt
    return rb.llr-ra.llr
  })[0]

  const defaultTarget=h1ModelFor(normClaim)||bestCandidate
  const version=!claimed&&versionResult(versions,words,versionWords,numeric)
  if(version&&Array.isArray(pairWords)&&pairWords.length===PAIR_LENGTH&&pairWords.filter(Boolean).length>=MIN_PAIR_WORDS){
    version.pairValid=pairWords.filter(Boolean).length
    if(version.reason==='earlier_pair'){
      const decision=separatePair(pairTerms,[...words,...versionWords,...pairWords],numeric)
      if(EARLIER_PAIR.includes(decision.model)){
        version.model=decision.model
        version.reason='match'
        version.pairEvidence=decision
      }
    }
  }
  const scored={
    validWords,
    ...(version?{version}:{}),
    numCount:numbers.length,
    defaultTarget,
    defaultChannelA:byModel[defaultTarget].channelA,
    numeric,
    byModel
  }
  return {
    ...formatH1Outcome(scored,claimed,modelKey),
    channel,
    uploaded:false
  }
}
