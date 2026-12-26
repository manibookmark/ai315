export const VERSION_IDS=Object.freeze([
 'gpt-6.3-astra','gpt-6.2-astra','gpt-6.2-sol','gpt-6-astra','gpt-6.1-sol','gpt-6.1-terra',
 'gpt-6-sol','gpt-6-luna','gpt-5.6-luna'
])
export const VERSION_LENGTH=24
export const MIN_VERSION_WORDS=20
export const PAIR_LENGTH=10
export const MIN_PAIR_WORDS=9
export const EARLIER_PAIR=Object.freeze(['gpt-6.1-sol','gpt-6-astra'])
export const VERSION_EXACT=VERSION_IDS
export function versionLabel(id){
 if(!VERSION_IDS.includes(id))return null
 const [,generation,line]=id.split('-')
 return 'GPT-'+generation+' '+line[0].toUpperCase()+line.slice(1)
}
