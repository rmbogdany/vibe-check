import { describe, expect, it } from 'vitest'
import { visitorKey } from './visitor-key'

describe('visitorKey', () => {
  it('counts each IPv4 address on its own', () => {
    expect(visitorKey('203.0.113.7')).toBe('203.0.113.7')
  })

  it.each([
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
    ['2001:db8:1:2::9', '2001:db8:1:2'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['2001:db8::1:2:3:4:5', '2001:db8:0:1'],
    ['::1', '0:0:0:0'],
  ])('counts %s as part of its /64 block', (ip, block) => {
    expect(visitorKey(ip)).toBe(block)
  })
})
