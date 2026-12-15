import { ImageOff, LoaderCircle } from 'lucide-react'
import { useState } from 'react'

interface DetailsPosterProps {
  name: string
  medium: string | null
  original: string | null
}

type ImageStatus = 'loading' | 'loaded' | 'failed'

/** Shows the small poster at once and the large one over it when it loads. */
export function DetailsPoster({ name, medium, original }: DetailsPosterProps) {
  // A missing image is the same as a failed one: there is nothing to wait for.
  const [mediumStatus, setMediumStatus] = useState<ImageStatus>(
    medium === null ? 'failed' : 'loading',
  )
  const [originalStatus, setOriginalStatus] = useState<ImageStatus>(
    original === null ? 'failed' : 'loading',
  )

  const alt = `Постер серіалу «${name}»`
  const statuses = [mediumStatus, originalStatus]
  const isVisible = statuses.includes('loaded')
  const isLoading = !isVisible && statuses.includes('loading')

  return (
    <div className="relative mx-auto aspect-210/295 w-full max-w-xs overflow-hidden rounded-xl bg-zinc-200 md:max-w-none dark:bg-zinc-800">
      {medium !== null && mediumStatus !== 'failed' && (
        <img
          src={medium}
          // Only one of the two images has a name for screen readers.
          alt={originalStatus === 'failed' ? alt : ''}
          className={`absolute inset-0 size-full object-cover ${mediumStatus === 'loaded' ? '' : 'opacity-0'}`}
          onLoad={() => setMediumStatus('loaded')}
          onError={() => setMediumStatus('failed')}
        />
      )}
      {original !== null && originalStatus !== 'failed' && (
        <img
          src={original}
          alt={alt}
          className={`absolute inset-0 size-full object-cover ${originalStatus === 'loaded' ? '' : 'opacity-0'}`}
          onLoad={() => setOriginalStatus('loaded')}
          onError={() => setOriginalStatus('failed')}
        />
      )}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center text-zinc-600 dark:text-zinc-400">
          <LoaderCircle aria-hidden="true" className="size-10 animate-spin" />
        </div>
      )}
      {!isVisible && !isLoading && (
        <div className="flex size-full flex-col items-center justify-center gap-2 p-2 text-center text-sm text-zinc-600 dark:text-zinc-400">
          <ImageOff aria-hidden="true" className="size-10" />
          <span>Немає постера</span>
        </div>
      )}
    </div>
  )
}
