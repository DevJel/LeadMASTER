/** Conservative bulk recipient normalization. Never guesses or rewrites a mailbox identity. */
const LOCAL=/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i;
const LABEL=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
function validMailbox(value){
  if(value.length>254)return false;
  const at=value.lastIndexOf('@');
  if(at<1)return false;
  const local=value.slice(0,at),host=value.slice(at+1),parts=host.split('.');
  return local.length<=64&&LOCAL.test(local)&&parts.length>=2&&parts.every(x=>LABEL.test(x))&&/[a-z]/i.test(parts.at(-1));
}
/** Extract conservative ASCII mailbox addresses from arbitrary CSV or plain text. */
export function extractRecipientEmails(text){
 if(typeof text!=='string')throw new TypeError('Expected text');
 const candidate=/[a-z0-9.!#$%&'*+/=?^`_{|}~-]+@[a-z0-9.-]+/gi;
 const seen=new Set(),emails=[];
 for(const match of text.matchAll(candidate)){
  const before=match.index>0?text[match.index-1]:'';
  const end=match.index+match[0].length,after=text[end]||'';
  if((before&&/[\\p{L}\\p{N}@]/u.test(before))||(after&&/[\\p{L}\\p{N}@_-]/u.test(after)))continue;
  const value=match[0].replace(/\\.+$/,'').toLowerCase();
  if(!validMailbox(value))continue;
  if(!seen.has(value)){seen.add(value);emails.push(value)}
 }
 return emails;
}
/**
 * Parse a pasted recipient list into safe normalized addresses and review buckets.
 * Supports comma, semicolon, whitespace, CSV text and display-name forms.
 */
export function normalizeRecipientInput(text){
 if(typeof text!=='string')throw new TypeError('Expected text');
 const candidates=text.match(/[^\\s,;<>"]+@[^\\s,;<>"]*/g)||[];
 const emails=[],invalid=[],duplicates=[],seen=new Set();
 for(const raw of candidates){
  const value=raw.replace(/^[("'\\[]+/,'').replace(/[),.;:!?\\]}'"]+$/,'').trim().toLowerCase();
  if(!validMailbox(value)){invalid.push(raw);continue;}
  if(seen.has(value)){duplicates.push(value);continue;}
  seen.add(value);emails.push(value);
 }
 return {emails,invalid,duplicates,total:candidates.length};
}
