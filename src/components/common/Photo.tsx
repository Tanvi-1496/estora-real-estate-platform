import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { resolveImageUrl } from '../../utils/formatters'

export function Photo({
  src,
  alt,
  className = '',
  position,
}: {
  src?: string
  alt: string
  className?: string
  position?: string
}) {
  const [failed, setFailed] = useState(false)
  const resolved = resolveImageUrl(src)

  return (
    <div className={`relative isolate overflow-hidden bg-[#e8e4d8] ${className}`}>
      <div className="absolute inset-0 grid place-content-center text-forest/60">
        <ImageOff className="size-7" strokeWidth={1.5} aria-hidden="true" />
        <span className="sr-only">Image unavailable</span>
      </div>
      {!failed && (
        <img
          key={resolved}
          src={resolved}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: position }}
        />
      )}
    </div>
  )
}

export default Photo
