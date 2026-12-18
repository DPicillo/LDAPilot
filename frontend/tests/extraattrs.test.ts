import test from 'node:test'
import assert from 'node:assert/strict'
import { addExtraAttributes, isValidAttributeDescription, normalizeExtraAttributes, parseAttributeNames } from '../src/lib/extraAttributes.ts'

test('attribute descriptions', () => {
  for (const ok of ['pwdChangedTime', 'msDS-UserPasswordExpiryTimeComputed', '2.5.18.1', 'cn;lang-de']) assert.ok(isValidAttributeDescription(ok), ok)
  for (const bad of ['', '*', '+', '1.1', 'bad name', '9abc', '1..2', 'x;', 'a'.repeat(129)]) assert.ok(!isValidAttributeDescription(bad), bad)
})

test('normalize drops invalid and duplicate names, keeps the order', () => {
  assert.deepEqual(normalizeExtraAttributes([' pwdChangedTime ', 'PWDCHANGEDTIME', '*', 'createTimestamp']), ['pwdChangedTime', 'createTimestamp'])
  assert.deepEqual(normalizeExtraAttributes(undefined), [])
})

test('parse splits at commas and whitespace', () => {
  assert.deepEqual(parseAttributeNames('pwdChangedTime, createTimestamp\nentryUUID  bad!name'), {
    names: ['pwdChangedTime', 'createTimestamp', 'entryUUID'], invalid: ['bad!name'],
  })
})

test('add skips names already present', () => {
  assert.deepEqual(addExtraAttributes(['entryUUID'], ['ENTRYUUID', 'pwdChangedTime']), ['entryUUID', 'pwdChangedTime'])
})

import { suggestAttributes } from '../src/lib/extraAttributes.ts'

const SCHEMA = [
  { name: 'cn', usage: 'userApplications' },
  { name: 'pwdLastSet', usage: 'userApplications' },
  { name: 'pwdChangedTime', usage: 'directoryOperation' },
  { name: 'createTimestamp', usage: 'directoryOperation' },
  { name: 'msDS-UserPasswordExpiryTimeComputed', usage: 'userApplications' },
]

test('suggestions: contains-match, exact before prefix before rest, operational first', () => {
  assert.deepEqual(suggestAttributes(SCHEMA, 'pwd', []).map((s) => s.name), ['pwdChangedTime', 'pwdLastSet', 'pwd'])
  assert.deepEqual(suggestAttributes(SCHEMA, 'expiry', []).map((s) => s.name), ['msDS-UserPasswordExpiryTimeComputed', 'expiry'])
})

test('suggestions: empty query lists operational attributes first and no custom row', () => {
  const rows = suggestAttributes(SCHEMA, '', [])
  assert.deepEqual(rows.slice(0, 2).map((s) => s.name), ['createTimestamp', 'pwdChangedTime'])
  assert.ok(rows.slice(0, 2).every((s) => s.operational))
  assert.ok(!rows.some((s) => s.custom))
})

test('suggestions: selected ones are left out, an exact schema name has no custom row, an unknown valid name has', () => {
  assert.deepEqual(suggestAttributes(SCHEMA, 'pwdChangedTime', ['pwdchangedtime']).map((s) => s.name), [])
  assert.deepEqual(suggestAttributes(SCHEMA, 'pwdChangedTime', []).map((s) => s.name), ['pwdChangedTime'])
  assert.deepEqual(suggestAttributes(SCHEMA, 'fooBar', []), [{ name: 'fooBar', operational: false, custom: true }])
  assert.deepEqual(suggestAttributes(SCHEMA, 'bad!name', []), [])
})

test('suggestions: limit', () => {
  const many = Array.from({ length: 200 }, (_, i) => ({ name: `attr${i}`, usage: 'userApplications' }))
  assert.equal(suggestAttributes(many, 'attr', [], 30).length, 31)
})
