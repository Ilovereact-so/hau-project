'use client'

import * as React from 'react'
import { cn } from './utils'

/**
 * Kontener z poziomym przewijaniem i dodatkowym paskiem przewijania NAD treścią.
 * Przy długich tabelach dolny pasek jest widoczny dopiero po zjechaniu na dół strony,
 * więc górny pasek (zsynchronizowany z dolnym) pozwala przewijać kolumny od razu.
 * Górny pasek pokazuje się tylko wtedy, gdy treść faktycznie jest szersza od kontenera.
 */
export function TopScrollSync({ children, className }: { children: React.ReactNode; className?: string }) {
  const topRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const syncing = React.useRef<'top' | 'body' | null>(null)
  const [scrollWidth, setScrollWidth] = React.useState(0)
  const [overflowing, setOverflowing] = React.useState(false)

  React.useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const measure = () => {
      setScrollWidth(body.scrollWidth)
      setOverflowing(body.scrollWidth > body.clientWidth + 1)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(body)
    if (body.firstElementChild) ro.observe(body.firstElementChild)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  // Po pojawieniu się górnego paska ustaw go w tej samej pozycji co tabela.
  React.useEffect(() => {
    if (overflowing && topRef.current && bodyRef.current) {
      topRef.current.scrollLeft = bodyRef.current.scrollLeft
    }
  }, [overflowing])

  const onTopScroll = () => {
    const top = topRef.current
    const body = bodyRef.current
    if (!top || !body) return
    if (syncing.current === 'body') {
      syncing.current = null
      return
    }
    syncing.current = 'top'
    body.scrollLeft = top.scrollLeft
  }

  const onBodyScroll = () => {
    const top = topRef.current
    const body = bodyRef.current
    if (!top || !body) return
    if (syncing.current === 'top') {
      syncing.current = null
      return
    }
    syncing.current = 'body'
    top.scrollLeft = body.scrollLeft
  }

  return (
    <>
      <div
        ref={topRef}
        onScroll={onTopScroll}
        aria-hidden
        className={cn('overflow-x-auto overflow-y-hidden border-b border-border bg-surface-muted/60', !overflowing && 'hidden')}
      >
        <div style={{ width: scrollWidth, height: 1 }} />
      </div>
      <div ref={bodyRef} onScroll={onBodyScroll} className={cn('overflow-x-auto', className)}>
        {children}
      </div>
    </>
  )
}
