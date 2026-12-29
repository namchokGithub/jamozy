import mascot from '../../assets/jamozy-mascot.webp'

/** The slime, as decoration only. Never place it beside active typing. */
export function Mascot({ className = '' }: { className?: string }) {
  return (
    <img
      src={mascot}
      alt=""
      width={432}
      height={432}
      decoding="async"
      className={`h-auto select-none ${className}`}
    />
  )
}
