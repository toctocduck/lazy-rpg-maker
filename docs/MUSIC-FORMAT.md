# The song format

A song is not a file you import: it is a few numbers inside the project, written
by the music window and played by the maker. That is why a game with four songs is
not a megabyte heavier, and why the exported HTML still plays them: a song travels
inside the project like a doll does, as a recipe and not as a recording.

This page documents the shape of that recipe, so anybody can read a project file,
write one by hand, or teach a script to write one. The numbers live in
`src/shared/music.ts`, and the tests check them. If this document and that file
ever disagree, the file is right.

## Four channels, always

A song has exactly **four tracks**, in this order. There is no way to ask for a
fifth: the maker is a maker of games for a handheld, and a handheld had four.

| # | Voice | What it is |
| --- | --- | --- |
| 1 | `pulse1` | a square wave, with one of four duty cycles |
| 2 | `pulse2` | the same, and the reason a melody can have a second line |
| 3 | `triangle` | the bass: no duty, no sharp edge |
| 4 | `noise` | a shift register: drums, wind, a waterfall |

Each track carries a **volume from 0 to 15** (zero is a silent channel) and, on the
two pulse channels, a **duty** of 12, 25, 50 or 75 percent. The triangle and the
noise keep the number but ignore it; it is there so a track is always the same
shape whatever voice it speaks with.

## Rows, notes, and time

```json
{
  "id": "m1",
  "name": "The village tune",
  "bpm": 108,
  "rows": 32,
  "loop": true,
  "tracks": [
    { "volume": 12, "duty": 50, "notes": [{ "row": 0, "length": 2, "pitch": 72 }] },
    { "volume": 8, "duty": 50, "notes": [] },
    { "volume": 11, "duty": 50, "notes": [] },
    { "volume": 7, "duty": 50, "notes": [] }
  ]
}
```

- **`bpm`** is beats per minute, a beat being a quarter note. 40 to 300; 120 if the
  number is missing.
- **`rows`** is how long one pass lasts. 8 to 128. **A row is a sixteenth of a
  beat**, so four rows to the beat and sixteen to a bar in four-four time.
- **`loop`** says whether the song starts again at the end or stops there.
- **`notes`** is the list of what a channel plays. A note is `row` (where it
  starts), `length` (how long it sounds, in rows) and `pitch` (a MIDI number: 60
  is the middle C, 69 is the A above it).
- **`pitch`** is 36 to 107, which is C2 to B7, and it is the same number on the
  noise channel: there it chooses how fast the shift register runs, so a high
  note is a hi-hat and a low one is a rumble.

**A channel plays one note at a time.** The window enforces it while you write, and
a project that arrives with two notes on the same channel is played as written:
both sound, which is not something the hardware could have done, and is a fair sign
that the file was not made here.

Seconds are not in the file. One row lasts `60 / bpm / 4` seconds and everything
else follows from it, so changing the speed of a song changes nothing else.

## What the reader refuses, and what it repairs

A project is read with the assumption that it may be old, hand-edited, or broken.

- a missing or unknown song id becomes `m1`, `m2`, in the order they appear;
- a duplicate id is renamed instead of overwriting the song that already had it;
- a song that is not an object is skipped;
- more than four tracks are cut to four, fewer are filled with empty ones;
- a note before the beginning is dropped, a note past the end is cut;
- a pitch outside the range is pulled inside it;
- an unknown duty becomes 50;
- a `defaultSongId` that names no song becomes `null`;
- an unknown or missing `music` block is music off, no songs, nothing chosen.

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
carry, not what you are listening to. A scene can change the song with a step:

```json
{ "kind": "music", "songId": "m1" }
```

A song of `null` stops the music. A step that names a song the project no longer has is
kept as `null`, so deleting a song never leaves a scene pointing at nothing.

## The wave file

*Download a wave file* in the music window renders one pass of the song, plus a
breath at the end, off the audio clock: mono, 32000 samples a second, 16 bits. No
device is opened, so the file comes out the same on a machine with the sound
switched off, and it is the quickest way to hear what you wrote before pressing
Play.
