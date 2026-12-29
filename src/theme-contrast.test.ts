/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Reads the real tokens, so a palette edit cannot quietly make text or
// practice glyphs unreadable (WCAG 2.2: 4.5:1 for text, 3:1 for graphics).
const css = readFileSync('src/index.css', 'utf8')
const darkStart = css.indexOf(":root[data-theme='dark']")
const tokensIn = (block: string) =>
  Object.fromEntries(
    [...block.matchAll(/--color-([\w-]+): (#[0-9a-f]{6})/g)].map((match) => [
      match[1],
      match[2],
    ]),
  )
const light = tokensIn(css.slice(0, darkStart))
const dark = { ...light, ...tokensIn(css.slice(darkStart)) }

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

const surfaces = ['card', 'page', 'page-soft', 'sand']
const pairs: [text: string, surface: string, minimum: number][] = [
  ...['ink', 'ink-soft', 'ink-muted', 'muted', 'subtle', 'key-label'].flatMap(
    (text) => surfaces.map((on): [string, string, number] => [text, on, 4.5]),
  ),
  ...['glyph-pending', 'glyph-current', 'glyph-correct', 'glyph-wrong'].flatMap(
    (glyph) =>
      [...surfaces, 'lavender-50'].map((on): [string, string, number] => [
        glyph,
        on,
        3,
      ]),
  ),
  ['lavender-600', 'lavender-100', 4.5],
  ['lavender-600', 'page-soft', 4.5],
  ['coral-700', 'sand', 4.5],
  ['mint-900', 'mint-100', 4.5],
  // Keycaps: label on face, then edge of the next key against the tray.
  ['mint-900', 'mint-200', 4.5],
  ['sky-700', 'sky-100', 4.5],
  ['coral-700', 'coral-100', 4.5],
  ['coral-700', 'surface', 4.5],
  ['peach-700', 'peach-100', 4.5],
  ['mint-600', 'page-soft', 3],
  ['peach-700', 'peach-50', 4.5],
  ['on-primary', 'primary', 4.5],
]

describe.each([
  ['light', light],
  ['dark', dark],
])('%s theme contrast', (_theme, tokens) => {
  it.each(pairs)('%s on %s is at least %s:1', (text, surface, minimum) => {
    expect(tokens[text]).toBeDefined()
    expect(tokens[surface]).toBeDefined()
    expect(contrast(tokens[text], tokens[surface])).toBeGreaterThanOrEqual(
      minimum,
    )
  })
})
