// Pastel accents follow Home: color stays on the icon, cards stay warm white.
export const accents = {
  coral: 'bg-coral-100 text-coral-600',
  lavender: 'bg-lavender-100 text-lavender-600',
  mint: 'bg-mint-100 text-mint-700',
}

export type Accent = keyof typeof accents

export const cardClass = 'rounded-3xl border border-line bg-card shadow-card'

export const pillLinkClass =
  'inline-flex min-h-11 items-center gap-1 justify-center rounded-full border border-line bg-surface/90 px-4 text-sm font-semibold text-ink-soft transition-colors hover:border-line-hover hover:text-coral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500'
