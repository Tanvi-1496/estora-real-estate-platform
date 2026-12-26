import { Link } from 'react-router-dom'

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="ESTORA home"
      className={`inline-flex min-h-11 items-center gap-2.5 ${light ? 'text-white' : 'text-forest'}`}
    >
      <svg
        width={30}
        height={30}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M3 21V9l9-6 9 6v12M7 21V11l5-3.5 5 3.5v10m-7 0v-8h4v8M2 21h20" />
      </svg>
      <span className="font-editorial text-[27px] font-semibold tracking-[.13em]">ESTORA</span>
    </Link>
  )
}

export default Brand
