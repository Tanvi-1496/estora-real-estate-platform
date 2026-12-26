import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { ui } from '../../utils/constants'

export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${
        wide ? 'max-w-4xl' : 'max-w-lg'
      } rounded-xl bg-white p-0 text-ink shadow-2xl backdrop:bg-deep/65`}
      aria-label={title}
    >
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-editorial text-2xl text-forest">{title}</h2>
          <button type="button" className={ui.iconButton} onClick={close} aria-label="Close dialog">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export default Modal
