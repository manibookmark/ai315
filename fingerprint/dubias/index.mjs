import detectorBytes from './upstream/shared_detector.bin'
import bank from './upstream/models.json' with {type:'json'}
import {decodeDetector} from './upstream/detector-codec.ts'
import {parseNumbers,requestedNumbers} from './upstream/fingerprint-core.js'
import {analyzeSharedOutputs} from './upstream/shared-detector.ts'
import {counts} from './catalog.mjs'
export {counts,meta,prompts} from './catalog.mjs'

let detector
const declined = (reason,used=0) => ({ranking:[],candidate:null,reason,used,scope:'reference-closed-set'})

// Strict three-reply mode. Dubias returns a calibrated distribution conditional on
// membership of its bank. There is no unknown class or claim of model identity.
export async function score(replies) {
  if (!Array.isArray(replies) || replies.length !== counts.length ||
      !counts.every((_,i)=>typeof replies[i]==='string' && replies[i].length<=8192))
    return declined('需要三条独立的整数回答。')
  const seen = []
  const outputs = counts.map((expected_count,i)=>{
    const numbers = requestedNumbers(parseNumbers(replies[i]),expected_count)
    seen.push(numbers)
    return {text:numbers.join(' '),expected_count}
  })
  const used = seen.filter((values,i)=>values.length>=Math.max(80,Math.ceil(counts[i]*.55))).length
  if (used!==3) return declined('只有 '+used+'/3 条回答达到 Dubias 最低长度。',used)
  // The same reply truncated to three different requested lengths is still one reply.
  if (seen.some((row,i)=>seen.slice(0,i).some(other=>
    row.slice(0,Math.min(row.length,other.length)).every((n,j)=>n===other[j]))))
    return declined('检测到重复数字序列，需要三条独立回答。')

  detector ??= decodeDetector(detectorBytes)
  const result = analyzeSharedOutputs(outputs,bank,detector)
  if (result.probability_status!=='reference_calibrated' || result.probability_scope!=='reference-closed-set')
    return declined(result.evidence.reason,result.used_outputs)
  const ranking = result.results.map(({model,score,probability})=>({label:model,score:probability,rawScore:score}))
  if (ranking.length !== bank.models.length ||
      ranking.some(({score},i)=>!Number.isFinite(score)||score<0||score>1||(i>0 && ranking[i-1].score<score)))
    return declined('Dubias 评分未通过完整性检查。',result.used_outputs)
  const tied = ranking[0].score===ranking[1].score
  return {
    ranking,candidate:tied ? null : ranking[0].label,used:result.used_outputs,scope:result.probability_scope,
    reason:tied ? 'Dubias 头两名并列，无法区分。' : '仅比较 Dubias 库内候选的相对权重，不排除库外模型。'
  }
}
