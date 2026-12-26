import * as dubiasEngine from './dubias/index.mjs'
import * as traceEngine from './modeltrace/index.mjs'
import {evaluate} from '../chat/engine.mjs'
import t2 from '../chat/reference-bank.json' with {type:'json'}
import {parseSample,validClaim,suite} from './input.mjs'
import {compare} from './compare.mjs'
import {identifyH1} from './h1/score.mjs'

export const fpMeta={dubias:dubiasEngine.meta,modeltrace:traceEngine.meta}

export async function identify(input){
  if(input?.mode==='h1')return identifyH1(input)
  const {replies,answers=null,claimed='',channel='agent'}=input||{}
  if(!validClaim(claimed)||!['agent','chat'].includes(channel))throw Error('请输入有效的标称型号及对话渠道。')
  const sample=parseSample(replies,answers)
  const dubias=await dubiasEngine.score(sample.replies)
  const modeltrace=await traceEngine.score(sample.replies)
  const lengths=sample.replies.map(r=>r.split(',').length)
  const outcome=compare(dubias,modeltrace,fpMeta,claimed,lengths)
  const auxiliary=answers?evaluate(answers,t2,channel):null
  return {suite,channel,...outcome,lengths,dubias,modeltrace,auxiliary,uploaded:false}
}
