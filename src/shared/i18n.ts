// The language of the workshop: English, and only English. The games carry
// their own language — whatever their author writes in the lines, the names
// and the scenes is what the players read — but the tool itself speaks one
// language, so the English text stays written where it is needed, in the code
// and in the HTML, and a missing phrase is never a broken screen.
//
// Variable parts are written with braces: t('Step {n}', { n: 3 }).

function fill(text: string, values: Record<string, string | number> | undefined): string {
  if (!values) return text
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name]
    return value === undefined ? whole : String(value)
  })
}

/** Returns the phrase as it is, with its variables filled in. */
export function t(phrase: string, values?: Record<string, string | number>): string {
  return fill(phrase, values)
}

/**
 * The phrase a field is named by on its control: the English text itself, since
 * the workshop speaks only English.
 */
export function englishOf(phrase: string): string {
  return phrase
}
