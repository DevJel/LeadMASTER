/** Shared conservative recipient parsing and validation for dashboard + Worker API. */
const LOCAL = /^[a-z0-9!#$%&'*+/=?^_\`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_\`{|}~-]+)*$/i;
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
export function isValidEmailAddress(input) {
  if (typeof input !== "string" || input.length > 254 || /[\s\u200B-\u200D\uFEFF]/u.test(input)) return false;
  const at = input.indexOf("@");
  if (at < 1 || at !== input.lastIndexOf("@")) return false;
  const local = input.slice(0, at), host = input.slice(at + 1);
  if (!local || local.length > 64 || !LOCAL.test(local) || !host || host.length > 253) return false;
  const labels = host.split(".");
  return labels.length >= 2 && labels.every(label => LABEL.test(label)) && /^[a-z]{2,63}$/i.test(labels.at(-1));
}
function cleanCandidate(raw) {
  return raw.normalize("NFKC").replace(/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000\uFEFF]/g, " ")
    .trim().replace(/^mailto:/i, "").replace(/^[<([{'"“‘]+/, "")
    .replace(/[>)}\]'".,:;!?”’]+$/, "").trim().toLowerCase();
}
function candidateTokens(text) {
  const normalized = text.normalize("NFKC").replace(/[\\u00a0\\u1680\\u2000-\\u200a\\u202f\\u205f\\u3000\\uFEFF]/g, " ");
  const malformed = [];
  const safeText = normalized.replace(/(?<![a-z0-9.!#$%&'*+/=?^_`{|}~@-])([a-z0-9.!#$%&'*+/=?^_`{|}~-]+)[ \\t]+([a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+)/gi, (match) => {
    malformed.push(match);
    return " ";
  });
  const tokens = safeText.split(/[\\s,;]+/u).map(raw => ({raw, value: cleanCandidate(raw)}))
    .filter(item => item.value && (item.value.includes("@") || /^[a-z0-9][a-z0-9._+-]*-[a-z0-9._+-]*$/i.test(item.value)));
  return {tokens,malformed};
}
export function extractRecipientEmails(text) {
  return normalizeRecipientInput(text).emails;
}
export function normalizeRecipientInput(text) {
  if (typeof text !== "string") throw new TypeError("Expected text");
  const {tokens,malformed} = candidateTokens(text), emails = [], invalid = [...malformed], duplicates = [], suggestions = [], seen = new Set();
  for (const {raw, value} of tokens) {
    const at = value.lastIndexOf("@"), domain = value.slice(at + 1);
    const common = {"gmial.com":"gmail.com","gmai.com":"gmail.com","yaho.com":"yahoo.com","outlok.com":"outlook.com","hotmial.com":"hotmail.com"};
    if (at > 0 && common[domain]) suggestions.push({original:raw,suggested:value.slice(0,at+1)+common[domain]});
    if (!isValidEmailAddress(value)) { invalid.push(raw); continue; }
    if (seen.has(value)) { duplicates.push(raw); continue; }
    seen.add(value); emails.push(value);
  }
  return {emails,invalid,duplicates,total:tokens.length+malformed.length,suggestions,original:text};
}
export function parseRecipientList(value, {max=1000}={}) {
  if (!(typeof value === "string" || Array.isArray(value))) return {ok:false,emails:[],invalid:["Recipient list must be text or an array."],duplicates:[]};
  if (Array.isArray(value) && value.some(item => typeof item !== "string")) return {ok:false,emails:[],invalid:["Every recipient must be a string."],duplicates:[]};
  const parsed = normalizeRecipientInput(Array.isArray(value) ? value.join("\n") : value);
  if (parsed.emails.length > max) return {...parsed,ok:false,invalid:[...parsed.invalid,"Recipient limit exceeded."]};
  return {...parsed,ok:parsed.invalid.length===0};
}
