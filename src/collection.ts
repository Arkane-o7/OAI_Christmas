// A slot belongs to the contribution and is never
// derived from its display name, sort order or the number of people in the room.
export interface Member {
  slot: number
  name: string
  color: string
  motif: number
  art?: string
  thumb?: string
  revision?: string
}

const aliases = [
  'Robin', 'Ivy', 'Cedar', 'Juniper', 'Pip', 'Clover', 'Maple', 'Aspen', 'Holly', 'Wren',
  'Basil', 'Bay', 'Amber', 'Lark', 'Mint', 'Cocoa', 'Birch', 'Frost', 'Tinsel', 'Fern',
  'Clove', 'Merry', 'Bramble', 'Ember', 'Starling', 'Comet', 'Thistle', 'Finch', 'Poppy', 'Ever',
  'Winter', 'Lumi', 'Plum', 'Willow', 'Pecan', 'Cinnamon', 'Rue', 'Sage', 'Aurora', 'Hazel',
  'Chestnut', 'Moss', 'Cosmo', 'Ginger', 'Spice', 'Mistletoe', 'Fable', 'Sunny', 'Mallow', 'Étoile',
  'Marigold', 'Snowdrop', 'Opal', 'Dove', 'Dawn', 'Glacier', 'Spruce', 'Noël', 'Oak', 'Solstice',
  'Cloud', 'Bluebell', 'Elm', 'Pearl', 'Snowbell', 'Walnut', 'Briar', 'Dusk', 'Nutmeg', 'Sparrow',
  'Onyx', 'Jasper', 'Flurry', 'Cherry', 'Snowcap', 'Orchid', 'Pepper', 'Dusty', 'Star', 'Almond',
  'Mist', 'Pine', 'Breeze', 'Indigo', 'Twilight', 'Reed', 'Cypress', 'Lily', 'River', 'Sky',
  'Violet', 'Honey', 'Biscuit', 'Lemon', 'Raven', 'Petal', 'Elder', 'Saffron', 'Moon', 'Morning Star',
]
export const glass = ['#ab1232', '#10735f', '#ca7725', '#214969', '#bb1625', '#884154', '#207579', '#b34727', '#993462']
const query = new URLSearchParams(location.search).get('members')
export const fixture = query !== null && /^\d+$/.test(query)
const count = fixture ? Math.min(aliases.length, Number(query)) : 0
export let members: Member[] = aliases.slice(0, count).map((name, slot) => ({
  name, slot, color: glass[slot % glass.length], motif: slot % 5,
}))
export let bySlot = new Map(members.map(member => [member.slot, member]))
export const pageOf = (slot: number | null) => Math.floor((slot ?? 0) / 5)
export function updateMembers(next: Member[]) {
  if (fixture || JSON.stringify(next) === JSON.stringify(members)) return
  members = next
  bySlot = new Map(members.map(member => [member.slot, member]))
}
