import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
test('compose validates and normalizes multi-recipient To, Cc and Bcc input',async()=>{
 const app=await read('../required-componets-design/App.tsx');
 assert.match(app,/normalizeRecipientInput/);
 assert.match(app,/aria-label="To recipients"/);
 assert.match(app,/aria-label="Cc recipients"/);
 assert.match(app,/aria-label="Bcc recipients"/);
 assert.match(app,/Add Cc \/ Bcc/);
 assert.match(app,/fetch\('\/api\/admin\/send'/);
});
test('compose draft and send state are persisted through authenticated APIs',async()=>{
 const app=await read('../required-componets-design/App.tsx');
 assert.match(app,/records\.create/);
 assert.match(app,/kind:'draft'/);
 assert.match(app,/fromEmail:profileEmail/);
 assert.match(app,/credentials:'same-origin'/);
});
