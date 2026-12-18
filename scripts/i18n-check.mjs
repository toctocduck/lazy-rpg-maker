// Checks every language against the English it translates.
//
//   node scripts/i18n-check.mjs            (missing phrases are a count, not a stop)
//   node scripts/i18n-check.mjs --strict   (a phrase still in English is an error)
//
// Three questions, and they are not the same question:
//
//   missing       the language has not reached this phrase yet. A count, because a
//                 translation grows commit by commit; an error with --strict,
//                 which is what a finished language is held to.
//   extra         the language has a phrase English does not: the words changed in
//                 the code and the translation is now a line nobody shows.
//   mismatched    the variables differ — {n} against {count} — which is a line
//                 that would show a brace to whoever reads it.
//
// The rules themselves are not written here: they are in src/shared/locales.ts,
// the same function the window uses to count, so that the command line and the
// page of the translations can never disagree.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { compareLocale, countOf, parseLocale } from '../src/shared/locales.ts'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const LOCALES = join(ROOT, 'locales')
const strict = process.argv.includes('--strict')

const english = parseLocale(await readFile(join(LOCALES, 'en.xml'), 'utf8'))
const names = (await readdir(LOCALES)).filter((name) => name.endsWith('.xml')).sort()

let failed = false
let checked = 0

for (const name of names) {
  if (name === 'en.xml') continue
  const file = parseLocale(await readFile(join(LOCALES, name), 'utf8'))
  const report = compareLocale(english, file)
  const counts = countOf(file)
  checked += 1
  const percent = counts.total ? Math.round((counts.done / counts.total) * 100) : 0
  console.log(`${name}: ${counts.done} of ${counts.total} translated (${percent}%)`)

  if (report.extra.length) {
    failed = true
    console.error(`  ${report.extra.length} phrase(s) English does not have:`)
    for (const key of report.extra.slice(0, 20)) console.error(`    ${JSON.stringify(key)}`)
    if (report.extra.length > 20) console.error(`    ... and ${report.extra.length - 20} more`)
  }
  if (report.mismatched.length) {
    failed = true
    console.error(`  ${report.mismatched.length} phrase(s) with different variables:`)
    for (const one of report.mismatched.slice(0, 20)) {
      console.error(
        `    ${JSON.stringify(one.key)}: {${one.wanted.join('} {')}} wanted, {${one.found.join('} {')}} found`
      )
    }
    if (report.mismatched.length > 20) console.error(`    ... and ${report.mismatched.length - 20} more`)
  }
  if (report.missing.length) {
    if (strict) {
      failed = true
      console.error(`  ${report.missing.length} phrase(s) still in English:`)
      for (const key of report.missing.slice(0, 20)) console.error(`    ${JSON.stringify(key)}`)
      if (report.missing.length > 20) console.error(`    ... and ${report.missing.length - 20} more`)
    } else {
      console.log(`  ${report.missing.length} phrase(s) still in English: shown as they are`)
    }
  }
}

if (!checked) {
  console.log('only English is here: nothing to check')
}

process.exit(failed ? 1 : 0)
