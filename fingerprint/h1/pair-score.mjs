import {EARLIER_PAIR} from './version-bank.mjs'

// Both classes have to pass the earlier-generation numeric gate first.
// Each answer can support one side just once. A marker was observed at
// most once on the opposing side across the two collections.
export function separatePair(terms,answers,numeric){
 const votes=[0,0],markers=[0,0],exclusive=[0,0]
 for(const [i,word,side,other] of terms){
  if(answers[i]!==word)continue
  votes[side]++
  if(other<=1)markers[side]++
  if(other===0)exclusive[side]++
 }
 const best=Number(votes[1]>votes[0]),next=1-best
 const lead=votes[best]-votes[next]
 const model=EARLIER_PAIR[best]
 const summary={lead,hits:votes[best],markers:markers[best]}
 const abstain={...summary,model:null}
 if(votes[best]<6||exclusive[next]>0)return abstain
 const repeated=lead>=4&&markers[best]>=2
 const broad=lead>=6&&markers[best]>=1&&markers[next]===0
 const distinctive=lead>=3&&exclusive[best]>=3
 if(!(repeated||broad||distinctive))return abstain
 // Only ModelTrace covers both. Do not use a second vote for 6 Astra
 // from a library that does not include 6.1 Sol.
 const rival=numeric.mtRanking?.[0]
 if(!rival||rival.label!==model&&rival.score>.8)return abstain
 return {...summary,model}
}
