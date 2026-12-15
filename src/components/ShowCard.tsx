import { ImageOff, Star } from 'lucide-react'
import { useState } from 'react'
import type { Show } from '../types/show.ts'

interface ShowCardProps {
  show: Show
}

export function ShowCard({ show }: ShowCardProps) {
  const [posterFailed, setPosterFailed] = useState(false)

  const name = show.name || 'Без назви'
  const year = show.premiered?.slice(0, 4) || 'Рік невідомий'
  const rating = show.rating?.average ?? null
  const posterUrl = show.image?.medium

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-black/10 dark:bg-zinc-900 dark:ring-white/10">
      <div className="aspect-[210/295] bg-zinc-200 dark:bg-zinc-800">
        {posterUrl && !posterFailed ? (
          <img
            src={posterUrl}
            alt={`Постер серіалу «${name}»`}
            loading="lazy"
            className="size-full object-cover"
            onError={() => setPosterFailed(true)}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-2 text-center text-sm text-zinc-600 dark:text-zinc-400">
            <ImageOff aria-hidden="true" className="size-10" />
            <span>Немає постера</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <h2 className="line-clamp-2 font-semibold break-words" title={name}>
          {name}
        </h2>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <span>{year}</span>
          {rating === null ? (
            <span>Немає рейтингу</span>
          ) : (
            <span className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
              <Star aria-hidden="true" className="size-4 fill-current" />
              <span className="sr-only">Рейтинг: </span>
              {rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
