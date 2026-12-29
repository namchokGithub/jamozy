import { useEffect, useId, useRef, type PropsWithChildren } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'

interface ModalProps extends PropsWithChildren {
  open: boolean
  title: string
  closeLabel?: string
  /** Width class for the dialog panel; defaults to a small dialog. */
  sizeClassName?: string
  /** `bottom` opens as a sheet at the lower edge, for long lists on phones. */
  placement?: 'center' | 'bottom'
  onClose: () => void
}

export function Modal({
  children,
  open,
  title,
  closeLabel = 'Close',
  sizeClassName = 'max-w-sm',
  placement = 'center',
  onClose,
}: ModalProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  // Read the latest onClose without re-running the open effect: callers often
  // pass an inline function, and re-running it would steal focus every render.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    dialogRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      previousFocus.current?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      data-dialog
      className={`fade-in fixed inset-0 z-50 grid justify-items-center bg-ink/30 ${placement === 'bottom' ? 'items-end p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]' : 'items-center p-4'}`}
      onClick={onClose}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`enter w-full ${sizeClassName} rounded-3xl border border-line bg-card p-6 shadow-popover`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id={titleId}
            className="text-xl font-bold tracking-tight text-ink"
          >
            {title}
          </h2>
          <Button
            aria-label={closeLabel}
            className="h-9 w-9 shrink-0 px-0 py-0"
            variant="ghost"
            onClick={onClose}
          >
            <X aria-hidden="true" size={18} />
          </Button>
        </div>
        {children}
      </section>
    </div>
  )
}
