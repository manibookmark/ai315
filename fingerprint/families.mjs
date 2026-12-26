// A model's credited developer and series, not a client, API host, or runtime.
// Keep concrete IDs pinned to the two shipped snapshots. A loose prefix may
// interpret a user's claim but cannot add a candidate to either bank.
const unknown=Object.freeze({company:null,family:null})
const series=new Map(),models=new Map()

function add(company,family,ids){
  const entry=Object.freeze({company,family})
  series.set(family.toLowerCase(),entry)
  for(const id of ids.split(' '))models.set(id,entry)
}

// https://developers.openai.com/api/docs/models/gpt-6-astra
add('OpenAI','GPT','gpt-4o gpt-5.4 gpt-5.5 gpt-5.6-sol gpt-5.6-terra gpt-5.6-luna gpt-6-astra gpt-6-sol gpt-6-luna gpt-6.1-sol gpt-6.1-terra gpt-6.2-sol gpt-6.2-astra gpt-6.3-astra')
// https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
add('Anthropic','Claude','claude-haiku-4.5 claude-sonnet-4.6 claude-sonnet-5 claude-opus-4.6 claude-opus-4.7 claude-opus-4.8 claude-opus-5 claude-fable-5.1 claude-fable-5 claude-opus-5.5 claude-sonnet-5.5 claude-haiku-5.5 claude-fable-5.2 claude-opus-5.6 claude-sonnet-5.6 claude-haiku-4-5-20251001 claude-sonnet-4-6 claude-opus-4-6 claude-opus-4-7 claude-opus-4-8 claude-opus-5-5 claude-sonnet-5-5 claude-haiku-5-5')
// https://deepmind.google/models/gemini/
add('Google','Gemini','gemini-2.5-pro gemini-3.1-pro-preview gemini-3.5-flash gemini-3.6-flash gemini-3.7-flash gemini-3.8-flash gemini-3.5-flash-lite gemini-4-carbon gemini-4-argon gemini-4-hydrogen gemini-4-neon gemini-helium')
// https://www.deepseek.com/en/transparency/
add('DeepSeek','DeepSeek','deepseek-v4.1-flash deepseek-v4-flash deepseek-v4-pro-0813 deepseek-v4-pro deepseek-v4-flash-0731 deepseek-v3.2 deepseek-v4.1-flash-1017 deepseek-v4.1-flash-1214')
// https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html
add('Amazon','Ergo','ergo-1.0')
// https://docs.bigmodel.cn/cn/update/new-releases
add('智谱','GLM','glm-5.2 glm-5.3 glm-5.3-flashx glm-5.3-flash glm-5.4')
// https://x.ai/pricing
add('xAI','Grok','grok-4.5 grok-4.6 grok-4.7')
// https://adp.intl.cloud.tencent.com/blog/tencent-hunyuan-hy4-preview-adp-enterprise
add('腾讯','Hunyuan','hy4-preview hy4 hy4-flash')
// https://www.kimi.com/en/help/new-user-guide/overview
add('月之暗面','Kimi','kimi-k3 kimi-k2.8-preview kimi-k3.1-pro kimi-k3.2-flash')
// https://mimo.xiaomi.com/mimo-v2-5
add('小米','MiMo','mimo-v2.5 mimo-v2.5-pro mimo-v2.6-flash mimo-v2.6-pro')
// https://www.minimax.io/
add('MiniMax','MiniMax','minimax-m3.1-flash minimax-m4')
// https://mistral.ai/research/
add('Mistral AI','Mistral','mistral-5-flash mistral-5-nano')
// https://ai.meta.com/blog/introducing-muse-spark-msl/
add('Meta','Muse','muse-spark-1.2 muse-spark-1.3 muse-wonder muse-ember muse-ember-1.1')
// https://www.alibabacloud.com/en/solutions/generative-ai/qwen
add('阿里巴巴','Qwen','qwen3.8-max-0902 qwen3.8-27b qwen3.8-omni-flash qwen3.8-flash qwen4-max qwen4-35b-a3b')
// https://seed.bytedance.com/en/seed2
add('字节跳动','Seed','seed-2.0-mini seed-2.0-lite seed-2.1-turbo')
// https://www.stepfun.com/news/step-5
add('阶跃星辰','Step','step-5-preview step-5')
// Cognition trained this release on Kimi K3. Credit the release, not the
// base model or the client that serves it. https://cognition.com/blog/swe-2-1
add('Cognition','SWE','swe-2.1')

// Documented base-weight derivatives that share pretraining priors on integer tasks.
// Never override release attribution; only surface lineage context when comparing ranks.
const derivatives=new Map([
  ['swe-2.1',Object.freeze({baseModel:'kimi-k3',baseFamily:'Kimi',baseCompany:'月之暗面',
    note:'公开资料显示 swe-2.1 基于 Kimi K3 继续训练，同基座微调版本在无语义整数分布上可能高度接近。'})]
])

function key(label){
  if(typeof label!=='string'||label.length>100||!/^[a-zA-Z0-9 ._-]+$/.test(label))return ''
  return label.trim().toLowerCase().replace(/[ _]+/g,'-')
    .replace(/^gpt(?=\d)/,'gpt-').replace(/^qwen-(?=\d)/,'qwen')
}

export function familyOf(label){
  return models.get(key(label))??unknown
}

export function lineageNote(first,second){
  const a=key(first),b=key(second)
  if(!a||!b)return null
  const da=derivatives.get(a),db=derivatives.get(b)
  const fb=familyOf(b).family||claimedFamily(b).family
  const fa=familyOf(a).family||claimedFamily(a).family
  if(da&&(b===da.baseModel||fb===da.baseFamily))return da.note
  if(db&&(a===db.baseModel||fa===db.baseFamily))return db.note
  return null
}

// Claim only. Family names or version-shaped labels can be compared at the
// family level without asserting that the exact model is in the reference set.
export function claimedFamily(label){
  const k=key(label)
  if(models.has(k))return models.get(k)
  if(series.has(k))return series.get(k)
  const m=/^([a-z]+)-?(?:[vkm]?\d+(?:\.\d+)*[a-z]?)(?:-[a-z0-9.]+)*$/.exec(k)
  if(m){
    if(k.split('-').slice(1).some(part=>series.has(part)))return unknown
    return series.get(m[1]==='hy'?'hunyuan':m[1])??unknown
  }
  if(/^claude-(?:opus|haiku|sonnet|fable)(?:-\d+(?:\.\d+)*(?:-[a-z0-9.]+)*)?$/.test(k))return series.get('claude')
  if(/^gemini-(?:flash|pro|ultra|nano)$/.test(k))return series.get('gemini')
  return unknown
}
