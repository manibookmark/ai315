// Shared by the offline CLI and the import endpoints. No dependency on Node or storage.
export const MODES = Object.freeze({ quick: 3, deep: 8 });
export const PROTOCOLS = Object.freeze(['chat', 'responses', 'anthropic']);
export const EFFORTS = Object.freeze(['default', 'low', 'medium', 'high']);
export const OUTCOMES = Object.freeze(['pass', 'fail', 'timeout', 'error', 'limited', 'auth', 'truncated', 'invalid']);
export const SUITE = 'tasks-1';
export const SCHEMA = 'zzz/v1';
const FIELDS = ['schema', 'observed_day', 'suite', 'protocol', 'effort', 'mode', 'outcomes', 'attempts', 'failures'];

export function validateReport(value) {
  const bad = () => { throw new TypeError('公开报告无效，请使用 AI315 Probe 的 export 命令重新生成。'); };
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== FIELDS.length || !FIELDS.every(k => Object.hasOwn(value, k))) bad();
  const { schema, observed_day, suite, protocol, effort, mode, outcomes, attempts, failures } = value;
  if (schema !== SCHEMA || suite !== SUITE || !PROTOCOLS.includes(protocol) ||
      !EFFORTS.includes(effort) || (protocol === 'anthropic' && effort !== 'default') ||
      typeof mode !== 'string' || !Object.hasOwn(MODES, mode)) bad();
  if (typeof observed_day !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(observed_day) ||
      !Number.isFinite(Date.parse(observed_day)) ||
      new Date(observed_day).toISOString().slice(0, 10) !== observed_day ||
      observed_day > new Date().toISOString().slice(0, 10)) bad();
  if (!Array.isArray(outcomes) || outcomes.length < 1 || outcomes.length > 3 * MODES[mode] ||
      attempts !== outcomes.length || Object.keys(outcomes).length !== outcomes.length) bad();
  for (let i = 0; i < attempts; i++) {
    if (!OUTCOMES.includes(outcomes[i]) || !Object.hasOwn(outcomes, i)) bad();
    if (i + 1 < attempts && ['auth', 'limited'].includes(outcomes[i])) bad();
  }
  if (failures !== outcomes.filter(x => x !== 'pass').length) bad();
  return {schema, observed_day, suite, protocol, effort, mode, outcomes: [...outcomes], attempts, failures};
}
