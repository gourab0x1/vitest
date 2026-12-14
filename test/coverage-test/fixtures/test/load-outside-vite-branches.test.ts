import { createRequire } from 'node:module'
import { expect, test } from 'vitest'

const { count } = createRequire(import.meta.url)('../src/load-outside-vite-branches.cjs')

test('counts positive elements', () => {
  expect(count([0, 1, -1, 2])).toBe(2)
})
