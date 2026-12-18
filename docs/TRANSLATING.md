# Translating the workshop

The program speaks English. Every phrase on a screen is written in the code in
English, and that sentence is also the key of the translation: `t('Save')` asks
the catalogue for `Save`. Nothing has an id to invent, and nothing has to be kept
in step with the words — which is why a phrase whose English is reworded quietly
leaves the catalogue instead of turning into a broken line.

A language is one file: `locales/it.xml`, `locales/de.xml`, and so on. One line
per phrase, the English on the left, your language on the right.

## The file

```xml
<?xml version="1.0" encoding="utf-8"?>
<locale code="it" name="Italiano">
  <glossary>
    <term key="scene">la mappa che si disegna, e il luogo in cui cammina l’eroe</term>
  </glossary>
  <section name="editor">
    <entry key="Save">Salva</entry>
  </section>
  <section name="game">
    <entry key="New game">Nuova partita</entry>
  </section>
</locale>
```

- `code` is two or three letters, and a country after a dash if you need one:
  `it`, `de`, `pt-BR`. It names the file and it is what the Preferences remember.
- `name` is the language in itself: `Italiano`, `Deutsch`, `Português`. It is what
  the list in the Preferences shows.
- `editor` is the window the maker works in. `game` is what a player reads in the
  exported game. Keep them apart: a translator of one is not always the other.
- `<entry key="...">` is one phrase. `where="..."` is optional and says where the
  phrase is seen; copy it from `en.xml` when a phrase is ambiguous.
- An **empty entry is no translation**: the English is shown. Never write a guessed
  line to make the count look better — a screen nobody understands is worse than
  a screen in English.
- `&amp;` `&lt;` `&gt;` `&quot;` are the only escapes. Nothing else is read.

`locales/en.xml` is **generated**. Do not edit it: it is written from the code by
the script below, and it is the list of what there is to translate.

## The commands

```bash
npm run i18n:extract    # rewrite locales/en.xml and the copy the program reads
npm run i18n:check      # compare every language with the English
npm run i18n:check -- --strict   # the same, but a phrase still in English is an error
```

`i18n:check` asks three questions and answers them separately:

| | meaning | when it fails |
| --- | --- | --- |
| missing | not reached yet | only with `--strict` |
| extra | English does not have this phrase any more | always |
| mismatched | the variables differ: `{n}` against `{count}` | always |

A finished language is held to `--strict`. A language still being written is not:
it is a count, and the count is how you see it grow.

## Writing a translation, in practice

1. Copy `locales/en.xml` to `locales/it.xml` and change `code` and `name`.
2. Translate the entries, a section at a time. Leave empty what you cannot decide.
3. `npm run i18n:extract && npm run i18n:check`.
4. Choose the language in *Preferences → Language* and look at the window. The
   long phrases break layouts: a button with a longer word in it is a bug worth
   reporting.

In the program itself, *Preferences → Language → the pencil* opens a page with
every phrase, the English above and a box to write in, and a Save button. On the
desktop it writes `locales/<code>.xml` beside the program; in the browser it
downloads the same file. The file it writes is the file described above, so what
comes out of the page is what a translator could have typed by hand.

## Handing it to a machine

Nothing in this program calls an AI. If you want one to draft a translation, paste
the file and this instruction into whatever assistant you use:

> Translate the values of the `<entry>` elements below into Italian, leaving the
> `key` attributes exactly as they are — they are the English phrases the program
> looks up, and a changed key is a lost line. Keep every `{name}` and `{n}`
> placeholder exactly as written, in the same spelling; you may move it inside the
> sentence if Italian needs it elsewhere. Keep the glossary at the top of the file
> as the vocabulary: the same word for *scene*, *errand*, *chapter*, *ground*,
> *character*, *card* in every line. Do not translate the names of the mechanics,
> the names of the games they come from, or the words `Lazy RPG Maker`. Leave empty
> any entry you are not sure about, rather than inventing. Return the file
> unchanged in shape, and nothing else.

Then read what comes back. A machine translation is a first draft: the phrases a
player reads ten times — the ones on the first screen — deserve a person's second
look.

## Where the program keeps the languages

`locales/*.xml` are the languages that travel with the program. The build copies
them into `src/shared/locales-data.ts`, because a page served in a browser cannot
open a folder; both the desktop window and the browser read that copy, so there is
one list and not two. A language made in the program itself lives beside the
preferences of the person who made it, and shadows the shipped one with the same
code.
