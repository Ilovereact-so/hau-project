'use client'

import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ImageOff, Shuffle, ListChecks, X } from 'lucide-react'
import type { HomeEditorData } from '@/lib/admin/homeLayout'
import { SUBCATEGORY_TILES_MAX } from '@/lib/homeLayout'
import { Badge } from '../kit/Badge'
import { IconButton } from '../kit/Button'
import { NoticeBox } from '../kit/EmptyState'
import { TextField } from '../kit/TextField'
import { cn } from '../kit/utils'

/*
 * Marketing → Strona główna → „Kafelki subkategorii” („Odkryj kategorie”).
 * Automatycznie = jak dotąd (po 2 losowe subkategorie z każdej kategorii,
 * przy każdej wizycie inne). Ręcznie = dokładnie wybrane, w tej kolejności.
 * Zapis razem z układem strony („Zapisz” u góry).
 */

const fold = (value: string) => value.toLocaleLowerCase('pl').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')

export function SubcategoryTilesEditor({
  value,
  onChange,
  data,
}: {
  value: string[]
  onChange: (next: string[]) => void
  data: Pick<HomeEditorData, 'categories' | 'subcategories' | 'subcategoryImages'>
}) {
  const [mode, setMode] = useState<'auto' | 'manual'>(value.length ? 'manual' : 'auto')
  const [query, setQuery] = useState('')

  const byId = useMemo(() => new Map(data.subcategories.map((sub) => [sub.id, sub])), [data.subcategories])
  const categoryTitle = useMemo(() => new Map(data.categories.map((c) => [c.id, c.title])), [data.categories])
  const published = (id: string) => Object.prototype.hasOwnProperty.call(data.subcategoryImages, id)
  const imageOf = (id: string) => data.subcategoryImages[id] ?? null
  const full = value.length >= SUBCATEGORY_TILES_MAX

  const groups = useMemo(() => {
    const q = fold(query.trim())
    const list = data.subcategories.filter((sub) => !q || fold(sub.title).includes(q) || fold(categoryTitle.get(sub.parentId ?? '') ?? '').includes(q))
    const map = new Map<string, typeof list>()
    for (const sub of list) {
      const key = sub.parentId ?? ''
      map.set(key, [...(map.get(key) ?? []), sub])
    }
    return [...map.entries()].map(([parentId, subs]) => ({ parentId, title: categoryTitle.get(parentId) ?? 'Bez kategorii', subs }))
  }, [data.subcategories, categoryTitle, query])

  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((other) => other !== id))
    else if (!full) onChange([...value, id])
  }
  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= value.length) return
    const next = [...value]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }
  const switchMode = (next: 'auto' | 'manual') => {
    setMode(next)
    if (next === 'auto') onChange([])
  }

  const thumb = (id: string, size = 'size-9') => {
    const url = imageOf(id)
    return (
      <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#93aba7]', size)}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- miniatura z CDN Sanity w panelu
          <img src={`${url}?w=96&h=96&fit=crop&auto=format`} alt="" className="size-full object-cover" />
        ) : (
          <ImageOff size={13} strokeWidth={1.5} className="text-white" aria-hidden />
        )}
      </span>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <fieldset className="grid gap-2 rounded-xs border border-border p-3">
        <legend className="px-1 text-xs font-semibold text-text">Które subkategorie pokazać w „Odkryj kategorie”?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            ['auto', Shuffle, 'Automatycznie', 'Po 2 losowe subkategorie z każdej kategorii (min. 2 w kategorii) — przy każdej wizycie inne.'],
            ['manual', ListChecks, 'Wybrane ręcznie', `Tylko wskazane, w Twojej kolejności (do ${SUBCATEGORY_TILES_MAX}).`],
          ] as const).map(([id, Icon, title, hint]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => switchMode(id)}
              className={cn(
                'flex items-start gap-2 rounded-xs border p-3 text-left transition-colors cursor-pointer',
                mode === id ? 'border-primary/60 bg-primary/5' : 'border-border bg-surface hover:border-border-strong',
              )}
            >
              <Icon size={15} strokeWidth={1.5} className={cn('mt-0.5 shrink-0', mode === id ? 'text-primary' : 'text-text-2')} aria-hidden />
              <span>
                <strong className="block text-xs font-medium text-text">{title}</strong>
                <span className="mt-0.5 block text-[11px] text-text-2">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      {mode === 'manual' && (
        <>
          <fieldset className="grid gap-2 rounded-xs border border-border p-3">
            <legend className="px-1 text-xs font-semibold text-text">
              Kafelki na stronie ({value.length}/{SUBCATEGORY_TILES_MAX})
            </legend>
            {value.length === 0 ? (
              <NoticeBox className="border-primary/30 bg-primary/5">
                Zaznacz subkategorie na liście niżej. Bez wyboru sklep pokazuje kafelki losowo.
              </NoticeBox>
            ) : (
              <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
                {value.map((id, index) => {
                  const sub = byId.get(id)
                  return (
                    <li key={id} className="flex items-center gap-2 rounded-xs border border-border bg-surface px-2 py-1.5">
                      <span className="w-5 shrink-0 text-center text-[11px] tabular-nums text-text-2">{index + 1}</span>
                      {thumb(id)}
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-xs font-medium text-text">{sub?.title ?? '(usunięta subkategoria)'}</strong>
                        <span className="block truncate text-[11px] text-text-2">{categoryTitle.get(sub?.parentId ?? '') ?? 'Bez kategorii'}</span>
                      </span>
                      {!sub || !published(id) ? <Badge tone="danger">nie pokaże się</Badge> : !imageOf(id) ? <Badge tone="neutral">bez zdjęcia</Badge> : null}
                      <span className="flex shrink-0 items-center gap-0.5">
                        <IconButton label="Wcześniej" className="size-7" disabled={index === 0} onClick={() => move(index, -1)}>
                          <ArrowUp size={13} strokeWidth={1.5} />
                        </IconButton>
                        <IconButton label="Później" className="size-7" disabled={index === value.length - 1} onClick={() => move(index, 1)}>
                          <ArrowDown size={13} strokeWidth={1.5} />
                        </IconButton>
                        <IconButton label="Usuń z kafelków" className="size-7" onClick={() => toggle(id)}>
                          <X size={13} strokeWidth={1.5} />
                        </IconButton>
                      </span>
                    </li>
                  )
                })}
              </ol>
            )}
          </fieldset>

          <fieldset className="grid gap-2 rounded-xs border border-border p-3">
            <legend className="px-1 text-xs font-semibold text-text">Dodaj subkategorie</legend>
            <TextField
              label="Szukaj"
              placeholder="Nazwa subkategorii albo kategorii…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {full && <p className="m-0 text-[11px] text-text-2">Osiągnięto limit {SUBCATEGORY_TILES_MAX} kafelków — usuń któryś, żeby dodać inny.</p>}
            <div className="max-h-[420px] overflow-y-auto pr-1">
              {groups.length === 0 && <p className="m-0 py-3 text-center text-xs text-text-2">Nic nie pasuje do „{query}”.</p>}
              {groups.map((group) => (
                <div key={group.parentId || 'none'} className="mb-3 last:mb-0">
                  <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wide text-text-2">{group.title}</p>
                  <ul className="m-0 grid list-none gap-1 p-0 sm:grid-cols-2">
                    {group.subs.map((sub) => {
                      const checked = value.includes(sub.id)
                      const disabled = !checked && (full || !published(sub.id))
                      return (
                        <li key={sub.id}>
                          <label
                            className={cn(
                              'flex items-center gap-2 rounded-xs border px-2 py-1.5 text-xs transition-colors',
                              checked ? 'border-primary/50 bg-primary/5' : 'border-border bg-surface',
                              disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-border-strong',
                            )}
                          >
                            <input type="checkbox" className="accent-primary" checked={checked} disabled={disabled} onChange={() => toggle(sub.id)} />
                            {thumb(sub.id, 'size-7')}
                            <span className="min-w-0 flex-1 truncate text-text">{sub.title}</span>
                            {!published(sub.id) ? <Badge tone="neutral">szkic</Badge> : !imageOf(sub.id) ? <Badge tone="neutral">bez zdjęcia</Badge> : null}
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </fieldset>
        </>
      )}
    </div>
  )
}
