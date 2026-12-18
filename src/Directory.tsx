import { useState } from 'react'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { SockIcon } from '@phosphor-icons/react/dist/csr/Sock'
import { GiftIcon } from '@phosphor-icons/react/dist/csr/Gift'
import { TreeEvergreenIcon } from '@phosphor-icons/react/dist/csr/TreeEvergreen'
import { bySlot, members, pageOf } from './collection'
import type { Destination, Visit } from './useNavigation'
import './directory.css'

const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()

export function Directory({ initial, go }: { initial: Destination['view']; go: Visit }) {
  const alphabet = [...members].sort((a,b) => a.name.localeCompare(b.name, 'en'))
  const [socks, setSocks] = useState(initial === 'stockings')
  const [search, setSearch] = useState('')
  const results = alphabet.filter(({name}) => normalize(name).includes(normalize(search)))
  function choose(slot: number) {
    go(socks ? 'stockings' : 'ornament', slot)
  }
  return <div className="directory">
    <h2>Find a <em>name</em></h2>
    <div className="lookup-type">
      <button aria-pressed={!socks} onClick={() => setSocks(false)}><TreeEvergreenIcon />Ornaments</button>
      <button aria-pressed={socks} onClick={() => setSocks(true)}><SockIcon />Stockings</button>
    </div>
    <label>
      <MagnifyingGlassIcon />
      <input type="search" aria-label="Search names" placeholder="Search names" autoFocus
        value={search} onChange={e => setSearch(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && results.length) choose(results[0].slot)
        }} />
    </label>
    <div className="names" key={search}>
      {results.map(person => <button key={person.slot} onClick={() => choose(person.slot)}>
        <i style={{color: person.color}} />{person.name}<ArrowRightIcon />
      </button>)}
      {!results.length && <span>No match. Try a shorter name.</span>}
    </div>
    <p aria-live="polite">{results.length} {results.length === 1 ? 'name' : 'names'}</p>
  </div>
}

interface Controls {
  page: Destination
  visit: Visit
  find: () => void
  edit?: () => void
  mine?: boolean
}

export function CollectionControls({ page: {view,slot}, visit, find, edit, mine }: Controls) {
  const page = pageOf(slot)
  const person = slot == null ? null : bySlot.get(slot)
  if (view === 'ornament' && person) {
    return <div className="inscription match">
      <div className="ornament-rule">Drag to turn</div>
      <button onClick={() => visit('stockings',person.slot)}><SockIcon />See stocking</button>
    </div>
  }
  if (view !== 'stockings' && view !== 'tree') return null
  if (!members.length && view === 'stockings') return <div className="browse empty">The first stocking will hang here.</div>
  const groups = [...new Set(members.map(m => pageOf(m.slot)))]
  const paging = view === 'stockings' && (groups.length > 1 || !groups.includes(page))
  const first = members.findIndex(m => pageOf(m.slot) === page)
  const visible = members.filter(m => pageOf(m.slot) === page).length
  function move(direction: number) {
    const target = direction > 0 ? groups.find(g => g > page) ?? groups[0] :
      [...groups].reverse().find(g => g < page) ?? groups[groups.length-1]
    visit('stockings', members.find(m => pageOf(m.slot) === target)!.slot, 'group')
  }
  return <div className="browse">
    {paging && <button aria-label="Previous stockings" onClick={() => move(-1)}><ArrowLeftIcon /></button>}
    {view === 'tree' && <button className="lookup" onClick={() => visit('gifts')}><GiftIcon />Gifts</button>}
    {view === 'tree' && edit && <button className="lookup hang" aria-haspopup="dialog" onClick={edit}>
      {mine ? 'My ornament' : 'Hang yours'}
    </button>}
    {members.length > 0 && <button className="lookup" aria-haspopup="dialog" onClick={find}>
      <MagnifyingGlassIcon />Find a name
    </button>}
    {paging && <button aria-label="Next stockings" onClick={() => move(1)}><ArrowRightIcon /></button>}
    {paging && <span aria-live="polite">{visible ? (first+1)+'–'+(first+visible)+' of '+members.length : 'More stockings'}</span>}
  </div>
}
