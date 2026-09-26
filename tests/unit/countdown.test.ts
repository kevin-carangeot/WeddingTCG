import { expect, it } from 'vitest'
import { formatCountdown } from '../../app/utils/countdown'
it('shows zeros at full stock and remaining server time otherwise', () => {
  expect(formatCountdown(5, 3600000, 123)).toBe('00:00')
  expect(formatCountdown(4, 3600000, 1000)).toBe('59:59')
  expect(formatCountdown(0, 3600000, 3600000)).toBe('00:00')
  expect(formatCountdown(4, 3600000, 0)).toBe('60:00')
})
