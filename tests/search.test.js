import { test } from 'node:test'
import assert from 'node:assert/strict'
import { searchTarget } from '../src/lib/search.js'

test('a MAC address opens the device check', () => {
  assert.equal(searchTarget('AA:bb:cc:11:22:33'), '/layout/device-lookup?mac=AA%3Abb%3Acc%3A11%3A22%3A33')
})

test('an activation code (with dashes or spaces) opens the codes list', () => {
  assert.equal(searchTarget('1234-5678 90'), '/layout/codes?q=1234567890')
})

test('anything else searches the device list; empty opens it', () => {
  assert.equal(searchTarget('aa:bb'), '/layout/customer?tab=devices&q=aa%3Abb')
  assert.equal(searchTarget('   '), '/layout/customer?tab=devices')
})
