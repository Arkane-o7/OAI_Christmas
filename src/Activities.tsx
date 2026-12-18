import { useRef, useState } from 'react'
import { CoffeeIcon } from '@phosphor-icons/react/dist/csr/Coffee'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import type { MarkerNodes, Mug } from './views'
import { playCue } from './sound'
import './activities.css'

const activities = [
  ['snowman', 'Snowman'], ['angels', 'Snow angels'], ['snowballs', 'Snowballs'],
] as const
export interface Outdoor {
  activity: typeof activities[number][0] | null
  restart: number
}

export function Street({playing, choose}: {playing: Outdoor['activity']; choose: (scene: Outdoor['activity']) => void}) {
  return <div className="street" role="group" aria-label="Outside the window">
    {activities.map(([key,label]) => <button key={key} aria-pressed={key === playing} onClick={() => choose(key)}>{label}</button>)}
  </div>
}

interface Note {
  key: Mug
  title: string
  dedication: string
  text: string
  link?: string
}

const notes: Note[] = [
  {
    key: 'red', title: import.meta.env.VITE_CREATOR_NAME || 'The creator', dedication: 'Created by',
    text: 'I wanted to see what our tree would look like if we could all decorate it together.',
    link: import.meta.env.VITE_CREATOR_LINK,
  },
  {
    key: 'green', title: import.meta.env.VITE_CONTRIBUTOR_NAME || 'A friend', dedication: 'With thanks to',
    text: 'Thanks for helping build this place. I saved you the green mug.',
    link: import.meta.env.VITE_CONTRIBUTOR_LINK,
  },
  {
    key: 'blue', title: 'For you', dedication: 'A seat by the fire',
    text: 'The blue mug is yours. Stay for the snow, and take the last slice of cake.',
  },
]

export function TableNotes({markers, settled}: {markers: React.RefObject<MarkerNodes>; settled: boolean}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [note, setNote] = useState(notes[2])
  return <>
    <div className="cups" inert={!settled}>
      {notes.map(item => <button key={item.key} className="cup" aria-label={'Read ' + item.key + ' mug note'}
        ref={node => { if (node) markers.current[item.key] = node
          else delete markers.current[item.key] }}
        aria-haspopup="dialog" onClick={() => {
          setNote(item)
          playCue('cup')
          dialog.current?.showModal()
        }}>
        <i aria-hidden="true" />
      </button>)}
      <span>Choose a mug</span>
    </div>
    <dialog ref={dialog} className="letter" aria-label="Mug note" onClick={e => {
      if (e.target === e.currentTarget) dialog.current?.close()
    }}>
      <div className="guide">
        <button className="close" aria-label="Close note" onClick={() => dialog.current?.close()}><XIcon /></button>
        <div className="ornament-rule"><CoffeeIcon /></div>
        <p>{note.dedication}</p>
        <h2><em>{note.title}</em></h2>
        <div className="hand">{note.text}</div>
        {note.link?.startsWith('https://') && <a href={note.link} target="_blank" rel="noopener noreferrer">
          Visit {note.title}’s site <ArrowUpRightIcon />
        </a>}
      </div>
    </dialog>
  </>
}
