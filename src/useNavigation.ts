import { useCallback, useEffect, useRef, useState } from 'react'
import { bySlot } from './collection'
import { places, type View } from './views'

export interface Destination {
  view: View
  slot: number | null
  groupOnly?: boolean
  back: 'room' | 'tree' | 'stockings'
}
export type Visit = (view: View, slot?: number | null, mode?: 'group' | 'individual') => void

function readPage(state: Destination | null): Destination {
  const view = state && Object.hasOwn(places, state.view) ? state.view : 'room'
  const slot = state?.slot != null && bySlot.has(state.slot) ? state.slot : null
  const back = view === 'ornament' ? (state?.back === 'stockings' ? 'stockings' : 'tree') : 'room'
  return { view, slot, back, groupOnly: !!state?.groupOnly }
}

export function useNavigation() {
  const redirect = useRef<Destination | null>(null)
  const [page, setPage] = useState(() => readPage(history.state?.christmas))
  const goBack = useCallback(() => {
    if (page.view !== 'room') history.back()
  }, [page.view])

  // The browser stack mirrors the room, a destination and an optional
  // close-up. Paging along a wall does not add steps to the return trip.
  const visit = useCallback<Visit>((view, slot = null, mode = 'individual') => {
    const groupOnly = mode === 'group'
    if (redirect.current || (view === page.view && slot === page.slot && groupOnly === page.groupOnly)) return
    if (view === 'room') {
      history.go(page.view === 'ornament' ? -2 : -1)
      return
    }
    const back = view !== 'ornament' ? 'room' :
      page.view === 'stockings' || (page.view === 'ornament' && page.back === 'stockings') ? 'stockings' : 'tree'
    const next: Destination = { view, slot, back, groupOnly }
    if (page.view === 'ornament' && view !== 'ornament') {
      redirect.current = next
      history.go(-2)
      return
    }
    const entering = view === 'ornament' && page.view !== 'ornament'
    if (entering && page.view !== 'tree' && page.view !== 'stockings') {
      // A lookup from the opening or another destination still has a
      // meaningful intermediate step when the visitor backs out.
      const tree = { christmas: { view: 'tree', slot: null, back: 'room' } }
      if (page.view === 'room') history.pushState(tree, '')
      else history.replaceState(tree, '')
    }
    if (page.view === 'room' || entering) history.pushState({ christmas: next }, '')
    else history.replaceState({ christmas: next }, '')
    setPage(next)
  }, [page])

  useEffect(() => {
    const restore = (event: PopStateEvent) => {
      document.querySelector<HTMLDialogElement>('dialog[open]')?.close()
      const next = redirect.current
      if (next) history.pushState({ christmas: next }, '')
      redirect.current = null
      setPage(next ?? readPage(event.state?.christmas))
    }
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.fullscreenElement && !document.querySelector('dialog[open]')) goBack()
    }
    window.addEventListener('popstate', restore)
    window.addEventListener('keydown', keydown)
    return () => {
      window.removeEventListener('popstate', restore)
      window.removeEventListener('keydown', keydown)
    }
  }, [goBack])
  return { page, visit, goBack }
}
