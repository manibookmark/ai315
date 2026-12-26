import {EARLIER_PAIR,VERSION_IDS,VERSION_EXACT,VERSION_LENGTH,MIN_VERSION_WORDS} from './version-bank.mjs'

// A shared answer gives little evidence. Smooth each empirical distribution
// with one draw from the equally weighted mixture of all reference models.
// The resulting log ratios are comparative scores, not probabilities.
export function compareWords({ids,entries},answers){
 const scored=entries.map(({model,size,counts})=>{
  const hits=ids.map((id,i)=>{
   const key=answers[id]
   return typeof key==='string'&&Object.hasOwn(counts[i],key)?counts[i][key]:0
  })
  return {model,size,hits,match:hits.reduce((s,x)=>s+x,0)/(size*ids.length)}
 })
 const common=ids.map((_,i)=>scored.reduce((s,r)=>s+r.hits[i]/r.size,0)/scored.length)
 for(const r of scored){
  r.score=r.hits.reduce((s,k,i)=>{
   const q=common[i]
   return q>0?s+Math.log((k+q)/((r.size+1)*q)):s
  },0)/ids.length
 }
 scored.sort((a,b)=>b.score-a.score)
 const ranking=scored.map(({model,score,match,size,hits})=>{
  const votes=Math.min(...scored.filter(r=>r.model!==model).map(r=>hits.reduce((n,k,i)=>
   n+Number(k/size-r.hits[i]/r.size>=.5),0)))
  return {model,score,match,votes}
 })
 return {ranking,margin:ranking[0].score-ranking[1].score,votes:ranking[0].votes}
}

// The two numeric libraries rank the same sequence. They are useful guards,
// not independent observations. Only ModelTrace has a 6.1 Sol entry.
const astraPair=new Set(['gpt-6.3-astra','gpt-6.2-astra'])
const earlierPair=new Set(EARLIER_PAIR)
function corroboration(model,numeric){
 const mt=numeric.mtRanking?.[0],dub=numeric.dubRanking?.[0]
 if(!mt||!dub)return false
 if(earlierPair.has(model)){
  return earlierPair.has(mt.label)&&dub.label==='gpt-6-astra'
 }
 if(astraPair.has(model)){
  return astraPair.has(mt.label)&&astraPair.has(dub.label)
 }
 if([mt,dub].some(row=>row.label!==model&&row.score>.5))return false
 return mt.label===model||dub.label===model
}

// Require Sol in BOTH top-two lists, a near tie in at least one, and a
// clear word margin. No older versions can participate in this exception.
function solNearTie(numeric){
 const id='gpt-6.2-sol',ratios=[]
 for(const list of [numeric.mtRanking,numeric.dubRanking]){
  const first=list?.[0],second=list?.[1]
  if(!second||!first||first.score<second.score)return false
  const sol=[first,second].find(row=>row.label===id)
  if(!sol||sol.score<.15||![first,second].some(row=>astraPair.has(row.label)))return false
  ratios.push(second.score/first.score)
 }
 return Math.max(...ratios)>=.8
}

export function versionResult(profile,words,extra,numeric){
 if(!Array.isArray(extra)||extra.length!==VERSION_LENGTH||extra.filter(Boolean).length<MIN_VERSION_WORDS)return null
 const {ranking,margin}=compareWords(profile,[...words,...extra])
 const {model,match,votes}=ranking[0]
 const evidence={valid:extra.filter(Boolean).length,margin,votes,match}
 const result=reason=>({...evidence,reason,model:reason==='match'?model:null})
 if(!numeric.modelLike||Math.max(numeric.mtGpt,numeric.dubGpt)<=.5)return result('family')
 // Break a lexical near tie only if both banks rank the same covered
 // generation first, with positive lexical evidence against every rival.
 // The Astra siblings and the missing 6.1 Sol entry make this unreliable
 // for those pairs. Do not promote them by numeric agreement.
 const mt=numeric.mtRanking?.[0],dub=numeric.dubRanking?.[0]
 if(mt&&dub&&mt.label===dub.label&&Math.max(mt.score,dub.score)>.5&&
    !astraPair.has(mt.label)&&!earlierPair.has(mt.label)){
  const support=ranking.slice(0,2).find(r=>r.model===mt.label)
  if(support&&VERSION_EXACT.includes(support.model)&&support.match>=.4&&support.votes>=5&&
     ranking[0].score-support.score<=.05){
   return {...evidence,model:support.model,match:support.match,votes:support.votes,
    margin:support===ranking[0]?margin:-margin,reason:'match',numericAgreement:true}
  }
 }
 if(!VERSION_IDS.includes(model)||match<.45)return result('weak')
 if(!corroboration(model,numeric)){
  if(model==='gpt-6.2-sol'&&match>=.50&&margin>=.15&&votes>=6&&solNearTie(numeric)){
   return {...result('match'),solNearTie:true}
  }
  return result('numeric_conflict')
 }
 // These two overlap in both channels. Being the closer of the two is
 // insufficient. Keep the pair as a hint only, never a reportable candidate.
 if(earlierPair.has(model))return result('earlier_pair')
 if(!VERSION_EXACT.includes(model))return result('weak')
 if(margin<.10||votes<3){
  return result(astraPair.has(model)&&astraPair.has(ranking[1].model)?'astra_pair':'close')
 }
 return result('match')
}
