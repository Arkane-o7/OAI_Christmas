import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { ArrowsClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowsClockwise'
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown'
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'
import { CopyIcon } from '@phosphor-icons/react/dist/csr/Copy'
import { ImageIcon } from '@phosphor-icons/react/dist/csr/Image'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import { glass, type Member } from './collection'
import { drawMotif } from './motif'
import { prepareArtwork } from './artwork'
import './atelier.css'

const colors = ['Cranberry', 'Evergreen', 'Amber', 'Midnight', 'Scarlet', 'Mulberry', 'Teal', 'Copper', 'Raspberry']
const motifs = ['Snowflake', 'Pine', 'Star', 'Heart', 'Bell']
const prompt = 'Help me design a small, personal emblem for our Christmas tree. Ask about my interests or a favorite memory, then suggest three ideas. Once I choose, create a square PNG with a transparent background. Use a single bold motif with warm enamel colors and fine gold edges. Fit all details inside the central circle. No text, borders, glow, or ornament hardware.'

type Design = Pick<Member, 'color' | 'motif' | 'name'>
type Artwork = { art: string | null; thumb?: string }
interface Props {
  member?: Member
  save: (draft: Design & Artwork) => Promise<void>
  back: () => void
  close: () => void
}

// A flat study of the inspection model. Keep the same glass, engraving, brass
// bands and central image size without creating a second WebGL context.
function paintPreview(canvas: HTMLCanvasElement, { color, motif, name }: Design,
  image: HTMLImageElement | null, reverse: boolean) {
  const c = canvas.getContext('2d')
  if (!c) return
  const tau = 2 * Math.PI
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 500, 680)
  const gradient = (g: CanvasGradient, ...stops: string[]) => {
    stops.forEach((fill, i) => g.addColorStop(i / (stops.length - 1), fill))
    return g
  }
  const gold = (x: number, width: number) => gradient(c.createLinearGradient(x,0,x+width,0),
    '#76360c', '#d79b48', '#fffbd6', '#f3bd53', '#914417', '#f2b654', '#ffefad', '#7c330e')
  function circle(x: number, y: number, r: number, fill?: string | CanvasGradient) {
    if (!c) return
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    if (fill) { c.fillStyle = fill; c.fill() }
  }
  c.fillStyle = gold(247, 6)
  c.fillRect(247, 0, 6, 586)
  c.strokeStyle = gold(223, 54)
  c.lineWidth = 7
  for (const y of [74, 526]) {
    circle(250, y, 21)
    c.stroke()
  }
  c.save()
  c.translate(250, 303)
  const r = 196
  circle(0, 0, r, color)
  c.clip()
  c.fillStyle = gradient(c.createRadialGradient(-65,-82,10,0,0,201),
    '#fff9c22b', '#ffe29608', '#33031328', '#12030b9e', '#210b1599', '#ffbf698a')
  c.fillRect(-r, -r, r*2, r*2)
  c.fillStyle = gradient(c.createRadialGradient(8,144,6,0,126,174),
    color, color+'8c', color+'00')
  c.fillRect(-r, -r, r*2, r*2)
  const filigree = gold(-r, r*2)
  c.strokeStyle = filigree
  for (const sign of [-1,1]) {
    for (const h of [129, 140]) {
      c.lineWidth = h === 129 ? 4 : 2
      c.beginPath()
      c.moveTo(-170, sign * (h - 24))
      c.quadraticCurveTo(0, sign * (h + 24), 170, sign * (h - 24))
      c.stroke()
    }
    for (let i = -10; i <= 10; i++) {
      const x = 167 * Math.sin(i * .144)
      circle(x, sign * (118 - x*x*.0009), i%2 ? 1.8 : 3.2, filigree)
    }
  }
  c.fillStyle = '#fff4c7'
  if (image && !reverse) {
    c.save()
    circle(0,0,106)
    c.clip()
    c.drawImage(image,-106,-106,212,212)
    c.restore()
    c.lineWidth = 3
    circle(0,0,106)
    c.stroke()
  } else {
    for (let i = 0; i < 36; i++) {
      const a = i * tau / 36
      circle(Math.cos(a) * 98, Math.sin(a) * 98, i%3 ? 1.6 : 3.5, filigree)
    }
    if (reverse) {
      c.font = '600 145px "Lora", serif'
      c.textAlign = 'center'
      c.fillStyle = '#fff4c7'
      c.fillText(Array.from(name)[0] ?? '✦', 0, 49, 120)
    } else drawMotif(c, motif, 0, 0, 74, '#fff4c7')
  }
  // Soft reflections from the room's high window and warm pin lights.
  c.fillStyle = gradient(c.createLinearGradient(-120,-182,-100,-46),
    '#fff8d690','#fffadd22','#ffffff00')
  c.beginPath()
  c.ellipse(-52,-105,122,63,-.42,0,tau)
  c.fill()
  for (const [x,y,size] of [[-112,-103,11],[-84,-121,4],[-127,-75,4],[137,-28,6],[155,74,4],[-104,122,5]]) {
    circle(x,y,size*4,gradient(c.createRadialGradient(x,y,1,x,y,size*4),
      '#ffffdf','#ffd77136','#ffbb4000'))
    circle(x,y,size,'#fffdeb')
  }
  c.strokeStyle = '#dffbff74'
  c.lineWidth = 5
  c.beginPath()
  c.arc(0,0,r-10,-.93,-.28)
  c.stroke()
  c.restore()
  const cap = gold(202,96)
  c.fillStyle = cap
  c.fillRect(204, 88, 92, 34)
  c.fillRect(201, 85, 98, 6)
  for (let i = 0; i < 12; i++) {
    const x = 202 + 8 * i
    c.fillStyle = gold(x, 8)
    c.fillRect(x, 94, 8, 28)
    circle(x+4, 122, 4, c.fillStyle)
  }
  c.fillStyle = gold(54,392)
  c.fillRect(54, 545, 392, 92)
  c.fillStyle = gradient(c.createLinearGradient(0,548,0,633), '#994a20','#64290f','#45180e')
  c.fillRect(59, 550, 382, 82)
  c.strokeStyle = '#ecbc6d'
  c.lineWidth = 1.5
  c.strokeRect(64, 555, 372, 72)
  for (const x of [79,421]) circle(x,591,5,gold(x-5,10))
  c.fillStyle = '#fff4d5'
  c.font = '600 63px "Source Sans 3", sans-serif'
  c.textAlign = 'center'
  c.fillText(name || 'Your name', 250, 610, 310)
}

function Preview({ design, art, reverse, turn }: {
  design: Design; art: string | null; reverse: boolean; turn: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setImage(null)
    setFailed(false)
    if (!art) return
    const source = new Image()
    source.onload = () => setImage(source)
    source.onerror = () => setFailed(true)
    source.src = art
    return () => { source.onload = source.onerror = null }
  }, [art])
  useLayoutEffect(() => {
    if (canvas.current) paintPreview(canvas.current, design, image, reverse)
  }, [design, image, reverse])
  return <button className="globe-study" type="button" onClick={turn}
    aria-label={reverse ? 'Preview front' : 'Preview reverse'} title="Turn ornament over">
    <canvas ref={canvas} width={1000} height={1360} aria-hidden="true" />
    <ArrowsClockwiseIcon />
    {failed && <span role="status">Artwork preview unavailable</span>}
  </button>
}

function Prompt() {
  const [state, setState] = useState<'ready' | 'copied' | 'manual'>('ready')
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      setState('copied')
    } catch { setState('manual') }
  }
  return <details className="art-prompt">
    <summary>Make artwork with ChatGPT<CaretDownIcon /></summary>
    <p>Paste this prompt in your own chat. Download your design and add it here.</p>
    <textarea readOnly aria-label="Art prompt" rows={3} value={prompt} onFocus={e => e.target.select()} />
    <div>
      <button type="button" onClick={copy} aria-live="polite">
        {state === 'copied' ? <><CheckIcon />Copied</> : <><CopyIcon />Copy prompt</>}
      </button>
      <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a>
    </div>
    {state === 'manual' && <p role="status">Select the prompt above to copy it manually.</p>}
  </details>
}

function nameIssue(value: string) {
  if (/[\p{Cc}\p{Cs}\p{Bidi_Control}\p{Zl}\p{Zp}]/u.test(value)) {
    return 'Remove hidden controls from your name.'
  }
  if (!value.replace(/[\p{Cf}\p{M}\s]/gu, '')) return 'Enter a name for your tag.'
  if (Array.from(value).length > 24) return 'Choose a name up to 24 characters.'
  return ''
}

export function Atelier({member, save, back, close}: Props) {
  const [name, setName] = useState(member?.name ?? '')
  const [color, setColor] = useState(member?.color ?? glass[0])
  const [motif, setMotif] = useState(member?.motif ?? 0)
  const [artwork, setArtwork] = useState<Artwork>({ art: member?.art ?? null })
  const [source, setSource] = useState<{ file: File; fit: boolean }>()
  const [reverse, setReverse] = useState(false)
  const [error, setError] = useState('')
  const [showNameIssue, setShowNameIssue] = useState(false)
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const tag = name.normalize('NFC').trim()
  const issue = nameIssue(tag)
  const explain = issue && (showNameIssue || tag.length > 0)
  const design = { name: tag, color, motif }

  useLayoutEffect(() => {
    const dialog = title.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [])

  async function upload(file: File, fit = false) {
    setError('')
    setReading(true)
    try {
      setArtwork(await prepareArtwork(file, fit))
      setSource({ file, fit })
      setReverse(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This file couldn’t be read. Try another image.')
    } finally { setReading(false) }
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving || reading) return
    if (issue) {
      setShowNameIssue(true)
      input.current?.focus()
      return
    }
    setError('')
    setSaving(true)
    try {
      await save({ ...design, ...artwork })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t reach the tree. Please try again.')
    } finally { setSaving(false) }
  }

  return <form className="guide atelier" onSubmit={submit} noValidate>
    <header>
      <button className="studio-back" type="button" onClick={back} aria-label="Return to guide"><ArrowLeftIcon /></button>
      <h2 ref={title} tabIndex={-1}>Your <em>ornament</em></h2>
      <button className="close" type="button" aria-label="Close guide" onClick={close}><XIcon /></button>
    </header>
    <div className="studio-body">
      <Preview design={design} art={artwork.art} reverse={reverse} turn={() => setReverse(value => !value)} />
      <fieldset disabled={saving} className="studio-fields">
        <label className="studio-label" htmlFor="tag-name">Display name
          <span aria-hidden="true">{Array.from(tag).length} / 24</span>
        </label>
        <input id="tag-name" type="text" ref={input} autoComplete="off" dir="auto" required
          maxLength={48} value={name} placeholder="Name on your stocking"
          aria-invalid={Boolean(explain)} aria-describedby={explain ? 'name-issue' : undefined}
          onKeyDown={e => {
            // Sharing requires activating the save button, including on a phone
            // keyboard where Return can trigger an implicit form submission.
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            if (issue) setShowNameIssue(true)
            else e.currentTarget.form?.querySelector<HTMLInputElement>('input[name=glass]:checked')?.focus()
          }}
          onChange={e => { setName(e.target.value); setError('') }} />
        {explain && <p className="studio-error" id="name-issue" role="alert">{issue}</p>}

        <fieldset>
          <legend className="studio-label">Glass color<span aria-hidden="true">{colors[glass.indexOf(color)]}</span></legend>
          <div className="studio-glass">
            {glass.map((shade,i) => <label key={shade} title={colors[i]}>
              <input type="radio" name="glass" value={shade} checked={shade === color}
                aria-label={colors[i]} onChange={() => { setColor(shade); setError('') }} />
              <span style={{backgroundColor: shade}}>{shade === color && <CheckIcon weight="bold" />}</span>
            </label>)}
          </div>
        </fieldset>

        <fieldset>
          <legend className="studio-label">{artwork.art ? 'Stocking motif' : 'Motif'}
            <span aria-hidden="true">{motifs[motif]}</span>
          </legend>
          <div className="studio-motifs">
            {motifs.map((label,i) => <label key={label} title={label}>
              <input type="radio" name="motif" value={i} checked={motif === i} aria-label={label}
                onChange={() => { setMotif(i); setReverse(false); setError('') }} />
              <canvas width={96} height={96} aria-hidden="true" ref={node => {
                const c = node?.getContext('2d')
                if (!c) return
                c.clearRect(0,0,96,96)
                drawMotif(c, i, 48, 48, 43, motif === i ? '#fff0cb' : '#274638')
              }} />
            </label>)}
          </div>
        </fieldset>

        <div className="studio-upload">
          <input type="file" accept="image/png,image/jpeg,image/webp" hidden ref={fileInput}
            aria-label="Artwork file" onChange={e => {
              const file = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (file) void upload(file)
            }} />
          <button type="button" disabled={reading} aria-describedby="art-limits"
            onClick={() => fileInput.current?.click()}>
            <ImageIcon />{reading ? 'Preparing…' : artwork.art ? 'Replace artwork' : 'Add artwork'}
          </button>
          {artwork.art && <button type="button" disabled={reading} onClick={() => {
            setArtwork({ art: null })
            setSource(undefined)
            setReverse(false)
            setError('')
          }}>Remove artwork</button>}
        </div>
        <p id="art-limits" className={source ? 'sr' : undefined}>PNG, JPEG or WebP up to 8 MB. The center fits the circle.</p>
        {source && <label className="studio-fit">
          <input type="checkbox" checked={source.fit} disabled={reading}
            onChange={e => void upload(source.file, e.currentTarget.checked)} />
          Fit the whole image inside the circle
        </label>}
        <Prompt />
        {error && <p role="alert" className="studio-error">{error}</p>}
        <button type="submit" disabled={reading || saving} className="studio-save">
          {saving ? 'Saving…' : member ? 'Save changes' : 'Hang on the tree'}
        </button>
        <p className="studio-note">Your name and design will be visible to everyone in the room.</p>
      </fieldset>
    </div>
  </form>
}
