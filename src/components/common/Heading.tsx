import type { ReactNode } from 'react'

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <div
      className={`flex items-center gap-2.5 text-sm font-semibold tracking-[.15em] uppercase ${
        light ? 'text-[#edcf94]' : 'text-[#755a32]'
      }`}
    >
      <span className={`h-px w-6 ${light ? 'bg-[#edcf94]' : 'bg-gold'}`} />
      {children}
    </div>
  )
}

export function Heading({
  tag,
  title,
  copy,
}: {
  tag?: string
  title: string
  copy?: string
}) {
  return (
    <div>
      {tag && <Eyebrow>{tag}</Eyebrow>}
      <h1 className="mt-2 font-editorial text-[clamp(2.2rem,5vw,3.4rem)] leading-[1.13] text-forest">
        {title}
      </h1>
      {copy && <p className="mt-3 max-w-2xl leading-7 text-muted">{copy}</p>}
    </div>
  )
}
