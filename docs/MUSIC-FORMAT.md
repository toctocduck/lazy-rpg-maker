# The song format

A song is not a file you import: it is a few numbers inside the project, written
by the music window and played by the maker. That is why a game with eight songs is
not a megabyte heavier, and why the exported HTML still plays them: a song travels
inside the project like a doll does, as a recipe and not as a recording.

This page documents the shape of that recipe, so anybody can read a project file,
write one by hand, or teach a script to write one. The numbers live in
`src/shared/music.ts`, and the tests check them. If this document and that file
ever disagree, the file is right.

## Two to eight tracks

A song holds **between 2 and 8 tracks**, in the order of the screen, and the music
window has buttons to add and remove them. A new song starts with **4** — the four
channels of a Game Boy. The ceiling is 8, the channels of an SNES (a GBA has 6
counting its two direct-sound PCM channels, a Game Boy 4): more than a handheld,
but the maker also makes 16-bit games, and nobody should have to delete a channel
to finish a song.

A track is not a fixed voice. Each one says what it plays:

| `role` | What it does |
| --- | --- |
| `melody` | notes from a scale, on an instrument you choose |
| `rhythm` | eight drums on a grid of steps |
| `silent` | nothing, without losing what is written on it |

Every track also has a **stereo place**: `pan` from -1 (left) to 1 (right), or
`null` for the automatic spread — the melodies fan out across the field and the
drums stay in the middle. The wave file keeps the same placement.

A melody wears a **voice of a bank** — `voice` is the voice's id, such as
`ocarina`, `strings` or `flute`, from the bank that is always present (the N64
palette) or from a sampled bank that was downloaded. The plain oscillators
(`pulse`, `triangle`, `saw`, `sine`, `noise`) still exist underneath as the
`instrument` field — that is what a voice falls back on when its bank is not
there, and what a drum track plays through, whatever its `instrument` says,
because a drum is a drum and not a note. A melody with no voice gets the first
voice of the built-in bank when the project is read.

## The metre of a track

Every track carries its own **time signature**, and it does not have to match the
others. A melody in three-four over drums in four-four is the sound of a waltz
against a march: the two come back together every three bars, and the window draws
each grid in its own metre.

```json
"signature": "5/4"
```

The signatures are `2/4`, `3/4`, `4/4`, `5/4`, `6/4`, `7/4`, `3/8`, `6/8`, `12/8`.

**A row is a sixteenth of a beat**, so a bar holds `beats * 4 * 4 / unit` rows:

| Signature | Rows in a bar |
| --- | --- |
| `4/4` | 16 |
| `3/4` | 12 |
| `5/4` | 20 |
| `6/8` | 12 |
| `12/8` | 24 |
| `3/8` | 6 |

The tempo is one number for the whole song: **`bpm`**, beats per minute, a beat
being a quarter note. One row lasts `60 / bpm / 4` seconds and everything else
follows from it.

## Patterns

Each track holds one to four **patterns**, and plays them in order, then starts
again. Patterns may be of different lengths: a two-bar phrase against a four-bar
one meets itself every four bars, which is polymeter and not a mistake.

`bars` is set by dragging the right end of the strip over a lane; the editor writes
whole bars and clamps to `1..8`. A pattern starts where the previous one ends, so its
left edge is a marker, not a grip. Copying a pattern puts its `rows` and `notes` on a
clipboard that is editor state and never saved; pasting writes those rows into the
lane you are on, rounded up to whole bars of that lane's metre.

```json
{
  "id": "m1",
  "name": "The village tune",
  "bpm": 108,
  "colour": "off",
  "media": "off",
  "loop": true,
  "tracks": [
    {
      "role": "melody",
      "instrument": "pulse",
      "duty": 50,
      "volume": 12,
      "scaleRoot": 0,
      "scale": "major",
      "tone": "off",
      "motion": "off",
      "echo": "off",
      "signature": "4/4",
      "patterns": [
        {
          "id": "p1",
          "bars": 2,
          "notes": [{ "row": 0, "length": 2, "pitch": 72, "drum": null }]
        }
      ]
    }
  ]
}
```

- **`bars`** is how many bars of the track's own metre the pattern holds: 1 to 8.
- **`notes`** is the list of what the pattern plays. A note is `row` (where it
  starts), `length` (how long it sounds, in rows), `pitch` (a MIDI number: 60 is
  the middle C, 69 is the A above it) and `drum`.
- **`drum`** is `null` on a melody track, and one of `kick`, `snare`, `hat`,
  `openhat`, `tom`, `clap`, `shaker`, `crash` on a drum track. On a drum track the
  `pitch` is kept but ignored.
- **`length`** goes from one row to the end of the pattern: an open hat is a hat
  with a longer length, not a different drum.

**A melody track plays one note at a time**, so a new note cuts whatever it runs
into on its own line; a drum track plays one note per drum per row, so a kick and a
snare may sound together but two kicks may not. The window enforces both while you
write.

## The scales

A melody is written in a scale, and the grid helps: the notes outside it are dimmed
and a click on one snaps to the nearest note of the scale, ties going up.

```json
"scaleRoot": 0,
"scale": "major"
```

`scaleRoot` is the key as a pitch class (0 is C, 9 is A). The scales are
`chromatic` (all twelve notes, which locks nothing), `major`, `minor`,
`harmonic`, `dorian`, `phrygian`, `lydian`, `mixolydian`, `locrian`,
`pentatonic-major`, `pentatonic-minor` and `blues`.

## The effects

There are three on a track and two on the song, and no more: a maker that offers
eighty knobs makes a person close the window.

| Field | Where | Values |
| --- | --- | --- |
| `tone` | track | `off`, `warm`, `bright`, `thin` |
| `motion` | track | `off`, `vibrato`, `tremolo`, `chorus` |
| `echo` | track | `off`, `little`, `much` |
| `colour` | song | `off`, `warm`, `drive`, `crush` |
| `media` | song | `off`, `tape`, `radio`, `vinyl` |

A tone is a filter on that track alone; a movement is a slow wave on its pitch, its
volume or its delay; an echo sends part of it to a shared delay line. `colour` and
`media` are the finish of the whole mix, applied after the tracks are summed. All
of them default to `off`, and a song with every field off is a clean square wave.

The names are borrowed from the way a small FM synthesizer is organised — a
character per patch, then a colour and a medium over everything — but the code is
this maker's own. See the credits in the README.

## What the reader refuses, and what it repairs

A project is read with the assumption that it may be old, hand-edited, or broken.

- a missing or unknown song id becomes `m1`, `m2`, in the order they appear;
- a duplicate id is renamed instead of overwriting the song that already had it;
- a song that is not an object is skipped;
- more than eight tracks are cut to eight, fewer than two are padded with empty melodies, and a song with none gets the default four;
- more than four patterns on a track are cut to four;
- `bars` is pulled into 1 to 8, `bpm` into 40 to 300, the volume into 0 to 15;
- a note before the beginning is dropped, a note past the end is cut;
- a pitch outside 36 to 107 is pulled inside it;
- an unknown role, scale, instrument, duty, signature or effect becomes the
  default of its kind;
- a `defaultSongId` that names no song becomes `null`;
- an unknown or missing `music` block is music off, no songs, nothing chosen;
- a scene's `song` that names a song nobody has becomes `null`.

## A song from the first version

Version 8 of the format had one list of notes and a `rows` count per track. When
such a project is opened, each track's notes become **one pattern**, with as many
bars as the rows need (`ceil(rows / rowsInABar)`), and nothing is lost. Writing the
project again writes the new shape, which is version 9.

## Where it goes in the project

```json
"music": {
  "enabled": true,
  "defaultSongId": "m1",
  "songs": [ ... ]
}
```

`enabled` is the rule in the Rules window: off means silence everywhere, whatever
the songs say. `defaultSongId` is the song a new game starts with, and it is also
what a loaded save goes back to, because a save carries where you are and what you
carry, not what you are listening to.

A scene may bring in a song of its own:

```json
{ "id": "s1", "name": "The treasure", "song": "m2" }
```

A scene with `"song": null` leaves the music alone: that is how one tune carries
from a room to the next, and how a boss theme can start in the corridor before the
door. A scene whose song does not exist is read as `null`, so deleting a song never
leaves a scene pointing at nothing.

A scene step can still change the music in the middle of a cutscene:

```json
{ "kind": "music", "songId": "m1" }
```

A song of `null` stops the music there.

## The list of songs, and the wave file

*Which song* — in a scene, or in the Rules window — opens the same list: every
song, its length, and a button that plays it before you choose. The choice is
written when you press *Choose*, so listening to five songs leaves nothing behind.

*Download a wave file* in the music window renders one pass of the song, plus a
breath at the end, off the audio clock: **stereo**, 32000 samples a second, 16
bits, left and right interleaved. No device is opened, so the file comes out the
same on a machine with the sound switched off, and it is the quickest way to
hear what you wrote before pressing Play.

## The MIDI file

*Export MIDI* and *Import MIDI* in the music window move a song between this
format and the standard one, through `src/shared/midi.ts` — a reader and a writer
for standard MIDI files written for this project, with no library and no code
borrowed.

**Export** writes format 1 at a fixed **96 PPQ**, so one row of the grid is always
24 ticks — a sixteenth note in every metre the maker has. Track 0 carries the
tempo (the song's `bpm`); then one MIDI track per song track, each playing its
patterns **once, in order** — the game loops every lane on its own, so the file
does not repeat anything to make lanes meet. Each track starts with its time
signature as a meta event. A rhythm track writes channel 10 with the GM drum keys
(kick 36, snare 38, closed hat 42, open hat 46, tom 45, clap 39, shaker 70, crash
49); a melody track writes its own channel (0 to 3) with the closest GM program
for its instrument. A silent track, or one at volume 0, writes no notes at all.

**Import** reads format 0 and 1. One tempo is used — the first — and if the file
has more, a warning says so. A file with more than eight tracks opens a picker to
choose which come in. Channel 10 becomes the rhythm track; a percussion key with
no equivalent in the eight drums becomes a closed hat, with a warning. A melody
track is made monophonic: of two overlapping notes the higher one is kept and the
lower counted in a warning. Every note is quantised to the grid of sixteenth rows
and lasts at least one row, and the notes moved are counted in a warning. A time
signature the maker does not have falls back to 4/4, with a warning. More than
four patterns of eight bars on a track are cut, with a warning. A file that is not
MIDI, or is cut short, is refused with a readable message and the song being
edited is left untouched.
