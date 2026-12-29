import type { ReactNode } from 'react'

export function SectionHeader({
  eyebrow,
  children,
}: {
  eyebrow: string
  children: ReactNode
}) {
  return (
    <div>
      <p className="text-sm font-semibold text-coral-600">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
        {children}
      </h2>
    </div>
  )
}
