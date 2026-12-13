// The corner of the character card where a person is made.
//
// One naked body, then the hair, the garment and the trousers drawn over it: the
// trick of every role playing game of 1998, and the reason a village can have
// twenty different faces without twenty files. Everything here is a choice on a
// recipe, and the preview is the real drawing, the same one the map and the game
// use.

import {
  CLOTH,
  DEFAULT_DOLL,
  DOLL_BODIES,
  DOLL_BOTTOMS,
  DOLL_HAIRS,
  DOLL_TOPS,
  DOLL_WIDTH,
  DOLL_HEIGHT,
  DOLL_STEPS,
  DOLL_ROWS,
  HAIRS,
  SKINS,
  dollSheet,
  bodyName,
  randomDoll,
  type Doll,
  type DollBody,
  type DollBottom,
  type DollHair,
  type DollTop
} from '../../shared/doll'
import { t } from '../../shared/i18n'

export interface DollHandlers {
  setDoll(id: string, doll: Doll | null): void
}

const HAIR_NAMES: Record<DollHair, () => string> = {
  bald: () => t('Bald'),
  short: () => t('Short'),
  long: () => t('Long'),
  bun: () => t('A bun'),
  cap: () => t('A cap')
}

const TOP_NAMES: Record<DollTop, () => string> = {
  bare: () => t('Nothing at all'),
  shirt: () => t('A shirt'),
  tunic: () => t('A tunic'),
  robe: () => t('A robe'),
  coat: () => t('A coat')
}

const BOTTOM_NAMES: Record<DollBottom, () => string> = {
  bare: () => t('Nothing at all'),
  trousers: () => t('Trousers'),
  shorts: () => t('Shorts'),
  skirt: () => t('A skirt')
}

const SKIN_NAMES = [() => t('Light'), () => t('Tan'), () => t('Brown'), () => t('Dark')]
const HAIR_COLOUR_NAMES = [
  () => t('Black'),
  () => t('Brown'),
  () => t('Chestnut'),
  () => t('Blond'),
  () => t('Grey'),
  () => t('Ginger')
]
const CLOTH_NAMES = [
  () => t('Blue'),
  () => t('Green'),
  () => t('Red'),
  () => t('Purple'),
  () => t('Sand'),
  () => t('Cream'),
  () => t('Orange'),
  () => t('Slate')
]

function make(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function field(text: string, control: HTMLElement, swatch?: string): HTMLLabelElement {
  const wrapper = document.createElement('label')
  wrapper.className = 'field'
  const name = make('span', '', text)
  wrapper.append(name)
  if (swatch) {
    const dot = make('span', 'doll-swatch')
    dot.style.background = swatch
    wrapper.append(dot)
  }
  wrapper.append(control)
  return wrapper
}

function picker(
  key: string,
  options: Array<{ value: string; label: string }>,
  value: string,
  onChange: (value: string) => void
): HTMLSelectElement {
  const node = document.createElement('select')
  node.dataset.field = 'Doll'
  node.dataset.doll = key
  for (const option of options) {
    const entry = document.createElement('option')
    entry.value = option.value
    entry.textContent = option.label
    node.append(entry)
  }
  node.value = value
  node.addEventListener('change', () => onChange(node.value))
  return node
}

/**
 * The looks of one person: yes or no, and if yes the recipe with a preview that
 * is the real drawing. A sprite sheet, if there is one, wins: the note says so
 * instead of pretending otherwise.
 */
export function buildDollEditor(
  container: HTMLElement,
  id: string,
  doll: Doll | null,
  hasSheet: boolean,
  handlers: DollHandlers
): void {
  container.append(make('h4', 'doll-title', t('How this one looks')))

  const mode = picker(
    'looks',
    [
      { value: 'drawing', label: t('Built-in drawing') },
      { value: 'doll', label: t('A person shaped here') }
    ],
    doll ? 'doll' : 'drawing',
    (value) => handlers.setDoll(id, value === 'doll' ? { ...DEFAULT_DOLL } : null)
  )
  container.append(field(t('Appearance'), mode))

  if (hasSheet) {
    container.append(
      make(
        'p',
        'muted',
        t('An imported sprite takes precedence. Set Sprite back to the built-in drawing to shape this person.')
      )
    )
  }

  if (!doll) return

  const set = (patch: Partial<Doll>): void => handlers.setDoll(id, { ...doll, ...patch })

  const preview = document.createElement('canvas')
  preview.className = 'doll-preview'
  const sheet = dollSheet(doll)
  preview.width = sheet.width
  preview.height = sheet.height
  preview.title = t('Three steps for each of the four directions, as in a sprite sheet.')
  const ink = preview.getContext('2d')
  if (ink) ink.drawImage(sheet, 0, 0)
  container.append(preview)

  container.append(
    field(
      t('Body'),
      picker(
        'body',
        DOLL_BODIES.map((body) => ({ value: body, label: bodyName(body) })),
        doll.body,
        (value) => set({ body: value as DollBody })
      )
    ),
    // The letter is metadata, and the drawing is what it means: one line here,
    // instead of a silhouette spelled out in a drop-down.
    make(
      'p',
      'tiny-note',
      t('M, F or N: the shoulders, the hips, or neither. Nothing else changes.')
    ),
    field(
      t('Skin'),
      picker(
        'skin',
        SKINS.map((_, index) => ({ value: String(index), label: SKIN_NAMES[index]?.() ?? String(index) })),
        String(doll.skin),
        (value) => set({ skin: Number(value) })
      )
    ),
    field(
      t('Hair'),
      picker(
        'hair',
        DOLL_HAIRS.map((hair) => ({ value: hair, label: HAIR_NAMES[hair]() })),
        doll.hair,
        (value) => set({ hair: value as DollHair })
      ),
      HAIRS[doll.hairColour]
    ),
    field(
      t('Hair colour'),
      picker(
        'hairColour',
        HAIRS.map((_, index) => ({
          value: String(index),
          label: HAIR_COLOUR_NAMES[index]?.() ?? String(index)
        })),
        String(doll.hairColour),
        (value) => set({ hairColour: Number(value) })
      )
    ),
    field(
      t('What covers the body'),
      picker(
        'top',
        DOLL_TOPS.map((top) => ({ value: top, label: TOP_NAMES[top]() })),
        doll.top,
        (value) => set({ top: value as DollTop })
      ),
      CLOTH[doll.topColour]
    ),
    field(
      t('What covers the legs'),
      picker(
        'bottom',
        DOLL_BOTTOMS.map((bottom) => ({ value: bottom, label: BOTTOM_NAMES[bottom]() })),
        doll.bottom,
        (value) => set({ bottom: value as DollBottom })
      ),
      CLOTH[doll.bottomColour]
    ),
    field(
      t('The colour of the garment'),
      picker(
        'topColour',
        CLOTH.map((_, index) => ({
          value: String(index),
          label: CLOTH_NAMES[index]?.() ?? String(index)
        })),
        String(doll.topColour),
        (value) => set({ topColour: Number(value) })
      ),
      CLOTH[doll.topColour]
    ),
    field(
      t('The colour of the trousers'),
      picker(
        'bottomColour',
        CLOTH.map((_, index) => ({
          value: String(index),
          label: CLOTH_NAMES[index]?.() ?? String(index)
        })),
        String(doll.bottomColour),
        (value) => set({ bottomColour: Number(value) })
      ),
      CLOTH[doll.bottomColour]
    )
  )

  const row = make('div', 'row')
  const surprise = make('button', 'ghost small doll-surprise', t('Surprise me')) as HTMLButtonElement
  surprise.type = 'button'
  surprise.addEventListener('click', () => handlers.setDoll(id, randomDoll(Date.now())))
  const drawing = make('button', 'ghost small doll-drawing', t('Back to the drawing')) as HTMLButtonElement
  drawing.type = 'button'
  drawing.addEventListener('click', () => handlers.setDoll(id, null))
  row.append(surprise, drawing)
  container.append(row)

  container.append(
    make(
      'p',
      'muted',
      t('A person is a recipe, not a file. The walk is drawn here ({cols}×{rows} pixels) and the export carries it like a sprite sheet.', {
        cols: DOLL_WIDTH * DOLL_STEPS,
        rows: DOLL_HEIGHT * DOLL_ROWS.length
      })
    )
  )
}
