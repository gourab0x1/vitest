import { createRequire } from 'node:module'
import { expect } from 'vitest'
import {
  coverageTest,
  isV8Provider,
  normalizeURL,
  readCoverageMap,
  runVitest,
  test,
} from '../utils'

test('does not crash when file outside Vite is loaded (#5639)', async () => {
  await runVitest({
    include: [normalizeURL(import.meta.url)],
    coverage: { reporter: 'json', include: ['fixtures/src/load-outside-vite.cjs'] },
  })

  const coverageMap = await readCoverageMap()
  const fileCoverage = coverageMap.fileCoverageFor(
    '<process-cwd>/fixtures/src/load-outside-vite.cjs',
  )

  if (isV8Provider()) {
    expect(fileCoverage).toMatchInlineSnapshot(`
      {
        "branches": "0/0 (100%)",
        "functions": "0/1 (0%)",
        "lines": "1/1 (100%)",
        "statements": "1/1 (100%)",
      }
    `)
  } else {
    // On istanbul the instrumentation happens on Vite plugin, so files
    // loaded outside Vite should have 0% coverage
    expect(fileCoverage).toMatchInlineSnapshot(`
      {
        "branches": "0/0 (100%)",
        "functions": "0/1 (0%)",
        "lines": "0/1 (0%)",
        "statements": "0/1 (0%)",
      }
    `)
  }
})

coverageTest("load file using require so it's not intercepted by Vite", () => {
  const noop = createRequire(import.meta.url)('../fixtures/src/load-outside-vite.cjs')

  expect(noop).toBeTypeOf('function')
})

test('does not shift coverage offsets when file is loaded only via createRequire (#12303)', async ({
  skip,
}) => {
  skip(!isV8Provider(), 'V8 specific test')

  await runVitest({
    include: ['fixtures/test/load-outside-vite-branches.test.ts'],
    coverage: {
      reporter: 'json',
      include: ['fixtures/src/load-outside-vite-branches.cjs'],
    },
  })

  const coverageMap = await readCoverageMap()
  const fileCoverage = coverageMap.fileCoverageFor(
    '<process-cwd>/fixtures/src/load-outside-vite-branches.cjs',
  )

  expect(fileCoverage.getLineCoverage()).toMatchInlineSnapshot(`
    {
      "10": 4,
      "11": 4,
      "12": 4,
      "13": 4,
      "14": 4,
      "15": 4,
      "16": 2,
      "19": 1,
      "2": 1,
      "22": 1,
      "3": 1,
      "4": 4,
      "5": 4,
      "6": 4,
      "7": 4,
      "8": 4,
      "9": 4,
    }
  `)
  expect(fileCoverage.getBranchCoverageByLine()[15]).toMatchObject({
    covered: 2,
    total: 2,
  })
  expect(
    Object.entries(fileCoverage.statementMap)
      .filter(([, loc]) => loc.start.line >= 4 && loc.start.line <= 14 && loc.start.column >= 15)
      .map(([id]) => fileCoverage.s[id]),
  ).toEqual(Array.from({ length: 11 }, () => 0))
})
