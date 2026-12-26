import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { ui } from '../../utils/constants'

export function Empty({
  title,
  text,
  action,
  icon,
}: {
  title: string
  text: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className={`${ui.panel} grid justify-items-center gap-3 px-5 py-14 text-center`}>
      <span className="rounded-full bg-ivory p-4 text-forest">
        {icon || <Search className="size-6" strokeWidth={1.6} aria-hidden="true" />}
      </span>
      <h2 className="font-editorial text-2xl text-forest">{title}</h2>
      <p className="max-w-md text-muted">{text}</p>
      {action}
    </div>
  )
}

export default Empty
