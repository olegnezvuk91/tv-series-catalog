import { Search, X } from 'lucide-react'
import { useRef } from 'react'

interface SearchFieldProps {
  value: string
  onChange: (value: string) => void
}

export function SearchField({ value, onChange }: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  function handleClear() {
    onChange('')
    inputRef.current?.focus()
  }

  return (
    <div role="search" className="relative w-full md:max-w-sm">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-zinc-600 dark:text-zinc-400"
      />
      <input
        ref={inputRef}
        type="search"
        aria-label="Пошук серіалів за назвою"
        placeholder="Назва англійською, напр. Breaking Bad"
        autoComplete="off"
        enterKeyHint="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-11 w-full appearance-none rounded-xl bg-white pl-10 text-base text-ellipsis ring-1 ring-black/10 placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:bg-zinc-900 dark:ring-white/10 dark:placeholder:text-zinc-400 dark:focus-visible:outline-amber-400 [&::-webkit-search-cancel-button]:hidden ${value === '' ? 'pr-3' : 'pr-11'}`}
      />
      {value !== '' && (
        <button
          type="button"
          aria-label="Очистити пошук"
          onClick={handleClear}
          className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-xl text-zinc-600 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-amber-700 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:outline-amber-400"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      )}
    </div>
  )
}
