import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractRecipientEmails,normalizeRecipientInput} from '../src/recipient-import.mjs';

test('finds and deduplicates emails while ignoring names in messy CSV and text',()=>{
 const input='Full Name, Email\\n"Doe, Jane", "Jane+test@Example.COM"\\nOther;BOB@example.org; note\\nJane+test@example.com\\nName <third@example.net>.';
 assert.deepEqual(extractRecipientEmails(input),['jane+test@example.com','bob@example.org','third@example.net']);
});
test('ignores invalid local parts and domains rather than extracting fragments',()=>{
 const input='bad..dots@example.com a@bad..host x@@example.org üser@example.com person@-bad.com x@a.invalid_foo x@a.123';
 assert.deepEqual(extractRecipientEmails(input),[]);
});
test('accepts conservative aliases and hyphenated domains',()=>{
 assert.deepEqual(extractRecipientEmails("A_B+tag@sub-domain.example and test.o'clock@example.co.uk"),['a_b+tag@sub-domain.example',"test.o'clock@example.co.uk"]);
});
test('normalizes case and whitespace, removes duplicates and reports malformed addresses',()=>{
 const result=normalizeRecipientInput(' Jane Doe <Jane@Example.com>; jane@example.com, valid+tag@Example.org\\nnot-an-email; bad@@example.com; person@bad..host ');
 assert.deepEqual(result.emails,['jane@example.com','valid+tag@example.org']);
 assert.deepEqual(result.duplicates,['jane@example.com']);
 assert.deepEqual(result.invalid,['bad@@example.com','person@bad..host']);
 assert.equal(result.total,5);
});
test('does not guess or autocorrect invalid recipient domains',()=>{
 const result=normalizeRecipientInput('person@gmial.com person@outlook person@gmail.com');
 assert.deepEqual(result.emails,['person@gmail.com']);
 assert.deepEqual(result.invalid,['person@gmial.com','person@outlook']);
});
