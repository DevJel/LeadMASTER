import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractRecipientEmails,normalizeRecipientInput} from '../src/recipient-import.mjs';

test('finds and deduplicates emails while ignoring names in messy CSV and text',()=>{
 const input='Full Name, Email\n"Doe, Jane", "Jane+test@Example.COM"\nOther;BOB@example.org; note\nJane+test@example.com\nName <third@example.net>.';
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
 const result=normalizeRecipientInput(' Jane Doe <Jane@Example.com>; jane@example.com, valid+tag@Example.org\nnot-an-email; bad@@example.com; person@bad..host ');
 assert.deepEqual(result.emails,['jane@example.com','valid+tag@example.org']);
 assert.deepEqual(result.duplicates,['jane@example.com']);
 assert.deepEqual(result.invalid,['bad@@example.com','person@bad..host']);
 assert.equal(result.total,5);
});
test('does not guess or autocorrect invalid recipient domains',()=>{
 const result=normalizeRecipientInput('person@-gmial.com person@outlook person@gmail.com');
 assert.deepEqual(result.emails,['person@gmail.com']);
 assert.deepEqual(result.invalid,['person@-gmial.com','person@outlook']);
});
test('extracts recipients from Markdown mailto links and HTML mailto anchors',()=>{
 const input='- [Jane](mailto:Jane@Example.com)\n<a href="mailto:bob@example.org">Bob</a>';
 assert.deepEqual(extractRecipientEmails(input),['jane@example.com','bob@example.org']);
 assert.deepEqual(normalizeRecipientInput(input).emails,['jane@example.com','bob@example.org']);
});
test('imports quoted CSV and TSV cells with header rows',()=>{
 const input='Name,Email,Company\n"Doe, Jane",Jane@Example.com,Acme\nBob\tbob@example.org\tExample';
 assert.deepEqual(extractRecipientEmails(input),['jane@example.com','bob@example.org']);
});
test('normalizes JSON, EML and plain-text lists',()=>{
 const input='{"contacts":[{"email":"ONE@example.com"},{"email":"two@example.org"}]}\nTo: three@example.net';
 assert.deepEqual(extractRecipientEmails(input),['one@example.com','two@example.org','three@example.net']);
});
test('keeps malformed double-at addresses visible for review',()=>{
 const result=normalizeRecipientInput('valid@example.com broken@@example.com');
 assert.deepEqual(result.emails,['valid@example.com']);
 assert.deepEqual(result.invalid,['broken@@example.com']);
});
