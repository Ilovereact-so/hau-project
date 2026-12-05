import * as React from 'react'
import { cn } from './utils'
import { StickyHScroll } from './StickyHScroll'

export function DataTable({
  className,
  stickyScrollbar = false,
  dense = false,
  ...props
}: React.ComponentPropsWithoutRef<'table'> & {
  /** Poziomy pasek przewijania przyklejony do dołu widoku (dla długich, szerokich tabel). */
  stickyScrollbar?: boolean
  /** Mniejsze odstępy w komórkach (widok kompaktowy). */
  dense?: boolean
}) {
  const table = (
    <table
      className={cn('min-w-full border-collapse text-xs', dense && '[&_td]:px-2 [&_td]:py-2 [&_th]:px-2', className)}
      {...props}
    />
  )
  if (stickyScrollbar) {
    // Bez overflow-hidden na ramce: inaczej sticky przykleiłby pasek do ramki, a nie do widoku.
    return (
      <div className="rounded-md border border-border bg-surface shadow-1">
        <StickyHScroll>{table}</StickyHScroll>
      </div>
    )
  }
  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface shadow-1">
      <div className="overflow-x-auto">{table}</div>
    </div>
  )
}

export function Th({ className, ...props }: React.ComponentPropsWithoutRef<'th'>) {
  return (
    <th
      className={cn(
        'sticky top-0 z-10 border-b border-r border-border bg-surface-muted last:border-r-0',
        'px-3 py-2.5 text-left text-[11px] font-medium whitespace-nowrap text-text-2',
        className
      )}
      {...props}
    />
  )
}

export function Td({ className, ...props }: React.ComponentPropsWithoutRef<'td'>) {
  return <td className={cn('border-b border-border px-3 py-3 align-middle text-text', className)} {...props} />
}

export function Tr({ className, ...props }: React.ComponentPropsWithoutRef<'tr'>) {
  return (
    <tr
      className={cn('transition-colors duration-150 ease-(--ease) hover:bg-surface-muted/70', className)}
      {...props}
    />
  )
}
