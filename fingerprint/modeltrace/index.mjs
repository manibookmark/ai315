// ModelTrace v6. The upstream engine and portable bank are unmodified. See README.md and LICENSE.
import {analyzeGlobalOutputs, parseNumbers} from './fingerprint-core.js'
import bank from './unified_bank.json' with {type:'json'}
import {counts} from './prompts.mjs'
export {prompts, counts} from './prompts.mjs'

const version = '9dfc8ae9e6a162b5a7f27e088bf7db7e2ecca6ab'
export const meta = Object.freeze({
  name: 'ModelTrace',
  version,
  source: 'https://github.com/xqy2006/ModelTrace/tree/' + version,
  models: Object.freeze(bank.models.map(model => model.id)),
  samples: bank.models.reduce((n, model) => n + model.response_count, 0),
  builtAt: bank.built_at,
  method: bank.method.name,
  bankSha256: '8d5484b9e67df606d9bf00e59525be43c03386760176a13c42d92d37f723334a'
})

const declined = (reason, lengths = []) => ({
  candidate: null, reason, ranking: [], unknown: null, used: 0, counts: lengths
})

// Joint weights include ModelTrace's unknown class. Never rescale the visible
// leaders to 100% or treat these as an independent authentication probability.
export async function score(replies, expectedCounts = counts) {
  if (!Array.isArray(replies) || replies.length < 1 || replies.length > 3 ||
      !Array.isArray(expectedCounts) || expectedCounts.length < replies.length) {
    return declined('需要一至三组数字作答。')
  }
  const outputs = [], lengths = [], seen = new Set()
  let valid = 0
  for (let i = 0; i < replies.length; i++) {
    const text = replies[i], expected = expectedCounts[i]
    if (typeof text !== 'string' || text.length > 8192 || !Number.isInteger(expected) ||
        expected < 292 || expected > 342) return declined('答案格式或题目长度异常。')
    const values = parseNumbers(text)
    lengths.push(values.length)
    // Protect the quadratic feature extraction against oversized pasted runs.
    if (values.length > 512) return declined('单组整数过多，请核对每组作答的分隔位置。', lengths)
    if (values.length >= Math.max(80, Math.ceil(expected * 0.55))) {
      const key = values.join(',')
      if (seen.has(key)) return declined('多组作答完全相同，无法作为独立样本比较。', lengths)
      seen.add(key)
      valid++
    }
    outputs.push({text, expected_count: expected})
  }
  if (!valid) return declined('没有足够长的有效数字序列。', lengths)
  const result = analyzeGlobalOutputs(outputs, bank)
  const ranking = result.results.map(({model, probability}) => ({label: model, score: probability}))
  const unknown = result.unknown_probability
  const weights = [unknown, ...ranking.map(item => item.score)]
  if (!weights.every(w => Number.isFinite(w) && w >= 0 && w <= 1) ||
      Math.abs(weights.reduce((a,b) => a+b, 0) - 1) > 1e-8) {
    return declined('本次作答无法得到有效的指纹权重。', lengths)
  }
  const used = result.used_outputs
  const candidate = used === counts.length ? result.accepted_model : null
  const reason = used !== counts.length ? '有效作答不足三组，仅展示库内排序。'
    : candidate ? '首选权重及其相对次选、未知来源的优势均达到 ModelTrace 默认门槛。'
    : result.reject_reason_zh.replaceAll('概率', '权重') + '。'
  return {ranking, candidate, reason, used, unknown, counts: lengths}
}
