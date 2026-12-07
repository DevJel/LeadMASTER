import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractRecipientEmails,normalizeRecipientInput,isValidEmailAddress,parseRecipientList} from '../src/recipient-import.mjs';

test('supports mixed separators, casing, wrappers and preserves malformed candidates',()=>{
 const input='john.smith@gmail.com\nmaria.reyes@yahoo.com, invalid-email\nalex@@gmail.com; <support@operavaglobal.com>\njohn.smith@gmail.com\ntest@.com';
 const r=normalizeRecipientInput(input);
 assert.deepEqual(r.emails,['john.smith@gmail.com','maria.reyes@yahoo.com','support@operavaglobal.com']);
 assert.equal(r.duplicates.length,1);
 assert.deepEqual(r.invalid,['invalid-email','alex@@gmail.com','test@.com']);
 assert.equal(r.original,input);
});
test('mandatory dataset yields five unique valid, two duplicates and three invalid',()=>{
 const input=['john.smith@gmail.com','maria.reyes@yahoo.com','invalid-email','alex@@gmail.com','john.smith@gmail.com','test@.com','support@operavaglobal.com','hr@operavaglobal.com','duplicate@test.com','duplicate@test.com'].join('\n');
 const r=normalizeRecipientInput(input);
 assert.equal(r.emails.length,5); assert.equal(r.duplicates.length,2); assert.equal(r.invalid.length,3);
});
test('supports all requested separators and repeated imports',()=>{
 const values=['a@example.com','b@example.org','c@example.net'];
 for(const input of [values.join(' '),values.join(','),values.join(';'),values.join('\n'),values.join('\t'),values.join(' ,;\n\t ')]) assert.deepEqual(normalizeRecipientInput(input).emails,values);
 assert.equal(normalizeRecipientInput(values.join('\n')+'\n'+values.join('\n')).duplicates.length,3);
});
test('normalizes wrappers and Unicode whitespace without guessing domains',()=>{
 assert.deepEqual(normalizeRecipientInput('"JOHN.SMITH@GMAIL.COM" <maria.reyes@yahoo.com>\u00a0support@operavaglobal.com').emails,['john.smith@gmail.com','maria.reyes@yahoo.com','support@operavaglobal.com']);
 assert.deepEqual(normalizeRecipientInput('john@gmail john@gmial.com').emails,['john@gmial.com']);
 assert.equal(normalizeRecipientInput('john@gmial.com').suggestions[0].suggested,'john@gmail.com');
 assert.equal(normalizeRecipientInput('person@gmial.com').suggestions[0].suggested,'person@gmail.com');
});
test('does not apply provider-specific dot or plus rewriting',()=>{
 assert.deepEqual(normalizeRecipientInput('john.smith@gmail.com johnsmith@gmail.com john+tag@gmail.com').emails,['john.smith@gmail.com','johnsmith@gmail.com','john+tag@gmail.com']);
});
test('rejects a candidate split by accidental internal horizontal whitespace',()=>{
 const parsed=normalizeRecipientInput('first last@example.com');
 assert.deepEqual(parsed.emails,[]);
 assert.deepEqual(parsed.invalid,['first last@example.com']);
 assert.equal(parseRecipientList('first last@example.com').ok,false);
});
test('strict syntax rejects malformed local/domain parts and whitespace',()=>{
 for(const value of ['missing-at.example.com','@example.com','a@','a@@example.com','a..b@example.com','a@bad..host','a@-bad.com','a@bad-.com','a@host.c','a b@example.com','a@b.123']) assert.equal(isValidEmailAddress(value),false,value);
 assert.equal(isValidEmailAddress('valid+tag@sub-domain.example.co.uk'),true);
});
test('extracts addresses from common document formats',()=>{
 const input='Full Name, Email\n"Doe, Jane", "Jane+test@Example.COM"\nOther;BOB@example.org; note\nName <third@example.net>.\n- [Jane](mailto:Jane@Example.com)';
 assert.deepEqual(extractRecipientEmails(input),['jane+test@example.com','bob@example.org','third@example.net']);
});
test('backend parser rejects invalid entries and deduplicates valid recipients',()=>{
 const r=parseRecipientList('a@example.com, A@example.com; bad@@example.com');
 assert.equal(r.ok,false); assert.deepEqual(r.emails,['a@example.com']); assert.equal(r.duplicates.length,1); assert.deepEqual(r.invalid,['bad@@example.com']);
});
test('handles 150 recipients and enforces configured maximum',()=>{
 const list=Array.from({length:150},(_,i)=>'user'+i+'@example.com').join('\n');
 assert.equal(parseRecipientList(list,{max:1000}).emails.length,150);
 assert.equal(parseRecipientList(list,{max:100}).ok,false);
});
