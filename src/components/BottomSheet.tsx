import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useT } from '../hooks/useT'
import { IconButton } from './ui'

/*
  a sheet that slides up from the bottom on phones and sits in the middle on large
  screens. it uses the native dialog element, which already traps keyboard focus,
  closes with the escape key and hides the page behind it from screen readers.
*/
export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="sheet m-0 mt-auto w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-black/40 backdrop:backdrop-blur-[2px] sm:m-auto sm:max-w-lg"
    >
      {open ? (
        <div className="sheet-in max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-[var(--surface-solid)] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl">
          <div
            className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-[var(--line)] sm:hidden"
            aria-hidden="true"
          />
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight">
              {title}
            </h2>
            <IconButton icon="close" label={t.common.close} onClick={onClose} />
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  )
}
