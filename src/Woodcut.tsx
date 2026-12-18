// A two-ink winter vignette for the room index.
export function Woodcut() {
  return <svg viewBox="0 0 400 182" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <defs>
      <path id="spruce" d="M0 0 -6 19 -2 17 -10 30 -5 28 -13 43 -6 40 -16 57 -7 54 -19 73 0 69 18 74 8 55 14 57 6 41 12 44 5 28 9 30 3 17 6 19Z"/>
    </defs>
    <circle cx="298" cy="50" r="19" fill="#f9dfae"/>
    {Array.from({length:48},(_,i)=><circle key={i} cx={170+(i*91)%225} cy={8+(i*37)%121}
      r={i%5===0?1.3:.63} fill="#f4e7cb" opacity={.28+i%4*.15} />)}
    <path fill="#49605a" d="M80 173l112-62 21 5 39-36 10 6 24-19 22 24 49-35 43 24v104z"/>
    <path fill="#adc3ae" d="M224 109l28-29 10 6 24-19 22 24-19-13-3 5-6-4-18 14-8-6zM313 88l44-32 43 24-42-15-9 10 1-6z"/>
    <g fill="#273e38">{Array.from({length:20},(_,i)=><use key={i} href="#spruce"
      transform={`translate(${180+i*12} ${98+i*17%23}) scale(${.38+(i*19%7)*.065})`}/>)}</g>
    <path fill="#91a89e" d="M0 163Q144 174 266 136T400 129V182H0Z"/>
    <g fill="#122824">
      <use href="#spruce" transform="translate(239 74) scale(.96 1.11)"/>
      <use href="#spruce" transform="translate(217 101) scale(.7)"/>
      <use href="#spruce" transform="translate(370 48) scale(1.12 1.48)"/>
      <use href="#spruce" transform="translate(342 74) scale(.9 1.21)"/>
      <path d="M257 150v-27l22-23h28l21 27v20z"/>
      <path d="M304 110V94h7v22z" />
    </g>
    <path d="M308 92c-10-5 13-8 3-13s-3-8 10-14" stroke="#d8e0d0" strokeWidth="2.3" opacity=".54" fill="none"/>
    <path d="M276 98h33l22 26h-35zM253 124l23-26 4 4-23 25z" fill="#e2e3cd"/>
    <path d="M265 129h8v9h-8zm17 0h7v9h-7zm29 0h9v9h-9z" fill="#ffc274"/>
    <path d="M269 129v9m17 0v-9m29 0v9" stroke="#583929"/>
    <path d="M0 169Q124 167 178 158T322 143L400 132V183H0Z" fill="#cfdbcb"/>
    <path d="M0 148Q127 153 203 172Q308 160 400 142V183H0Z" fill="#132925"/>
    <use href="#spruce" transform="translate(394 88) scale(1.3)" fill="#132925"/>
  </svg>
}
