# The story format: flags, choices, effects

A conversation is not a script with a little language of its own. It is a list of
nodes inside the project, written by the window of the conversation and read by
the game, which is why a branching talk travels inside the project file and inside
the exported HTML and needs no interpreter.

This page documents that shape, so anybody can read a project file, write one by
hand, or teach a script to write one. The numbers live in `src/shared/doc.ts` and
the rules that read them in `src/shared/game.ts`; the tests check both. If this
document and those files ever disagree, the files are right.

## What a project carries

```json
{
  "version": 14,
  "flags": [
    { "id": "f1", "name": "A favour from the mage", "kind": "on", "start": false },
    { "id": "f2", "name": "Coins counted", "kind": "number", "start": 0 },
    { "id": "f3", "name": "The name he gave", "kind": "text", "start": "" }
  ],
  "conversations": [
    {
      "id": "t1",
      "ownerId": "p3",
      "nodes": []
    }
  ]
}
```

A flag has three parts that matter: `kind` (`on`, `number`, `text`), the `start`
value it is born with, and a `name` that is only ever read by a person. The `id` is
what everything else points at, and it never changes when the name does.

Every flag, conversation, quest and scene also carries a `chainId` or `null`: the
plot line it belongs to. A chain is a name and a colour, and a `chainId` that names
a chain that is not in `chains` is dropped when the file is read — a promise about
a thread nobody wrote is worse than no thread at all.

```json
"chains": [{ "id": "k1", "name": "The old key", "colour": "#e69f00" }]
```

A chain is also a **chapter** of the story, which is the same object with four more
fields. All four are optional: a file written before chapters existed opens as the
threads it had, and a field that is not there reads as one that says nothing.

```json
"chains": [
  {
    "id": "k1",
    "name": "The old key",
    "colour": "#e69f00",
    "placeId": "p1",
    "goal": "bring 3 mushrooms to Nonna",
    "cast": ["p3"],
    "done": { "mode": "all", "tests": [{ "kind": "quest", "questId": "q1", "state": "done" }] }
  }
]
```

`placeId` is the scene the chapter happens in, and it is cleared on load when no
such scene exists; `goal` is the sentence it asks, in the maker's own words; `cast`
is the people that sentence names, filtered to the characters the world really has;
and `done` is the gate every other part of the file uses — what has to be true for
the chapter after this one to open. The order of `chains` is the order of the story.

The colours are a fixed palette of nine (Okabe-Ito, adapted for a dark screen):
`#e69f00`, `#56b4e9`, `#009e73`, `#f0e442`, `#cc79a7`, `#d55e00`, `#9c8cf0`,
`#4fd1c5`, `#c8d14b`. Anything else in `colour` becomes the next free one of the
palette rather than a line nobody can see.

An errand is one object, and the five kinds differ only in which of its fields
mean something:

```json
"quests": [
  {
    "id": "q1", "name": "See the pond", "kind": "visit",
    "giverId": "p3", "targetId": "", "itemId": null, "count": 1,
    "placeId": "p1", "col": 9, "row": 17,
    "offer": ["Go and look at the water."], "remind": ["Still there?"],
    "done": ["Thank you."],
    "reward": { "itemId": null, "currencyId": "c1", "count": 20 },
    "chainId": "k1"
  }
]
```

`kind` is one of `talk`, `fetch`, `find`, `visit`, `fight`; `giverId` is who hands it
out and takes it back. `placeId` is the scene a `visit` happens in, and it is dropped
on load when no such scene exists. A file written before the field: the walk ends on
`col`, `row` of whichever scene the player is in, which is what it always did, and the
checks say so. `reward` is an item or a coin, never both, and a reward that names
something the world no longer has is dropped on load.

A conversation belongs to exactly **one** character (`ownerId`), and that
character points back at it (`conversationId`). Two conversations for the same
person is not a thing the file allows: the second one is dropped on load. A
conversation whose owner is not in the world is dropped too, because a character
who is not there cannot talk.

A character with a conversation ignores its plain `lines` while the conversation
exists; they stay in the file as the fallback of a world written before branches.

## Nodes

```json
{
  "id": "n1",
  "lines": ["Do you read the sky?"],
  "choices": [],
  "next": null
}
```

| Field | Meaning |
| --- | --- |
| `id` | Unique inside the conversation. Arrows use it. |
| `lines` | What is said, one sentence per entry, **two at most** |
| `choices` | What can be answered, **three at most** |
| `next` | Where it goes when there is nothing to answer, or `null` to end |

A node with words and answers reads the words first, then offers the answers. A
node with no words opens with the answers already waiting. A node with neither
words nor answers is not a beat but a jump: it is stepped over in the same press,
which is how a story is routed without writing a node that says nothing. Such a
node with no `next` either is a mistake and is dropped when the file is read.

Two lines is not a limitation of the format but of the box: the answers need the
room under the text, and a box that covers them is a box nobody can play.

## Answers

```json
{
  "id": "c1",
  "text": "A little.",
  "when": { "mode": "all", "tests": [] },
  "effects": [
    { "kind": "give", "itemId": "i1", "count": 1 },
    { "kind": "flag", "flagId": "f1", "op": "set", "value": true }
  ],
  "to": "n2",
  "once": true
}
```

| Field | Meaning |
| --- | --- |
| `text` | One line, read in the answers box |
| `when` | The gate: offered only when it opens. Empty means always |
| `effects` | Up to three things that happen when it is taken |
| `to` | The node it jumps to, or `null` to end the conversation |
| `once` | Taken once, then gone for the rest of the save |

`once` is not a shortcut for a flag: the game keeps the list of answers already
taken (`usedChoices` in the save), so an answer marked once disappears even when
the answer itself changes in a later version of the project.

## The gate

A gate is a question, and there are three things it can ask about: a flag, an
errand and a thing in the bag. They sit in the same list, told apart by `kind`, so
a person who has to be there, a door that has to open and an answer that has to be
offered are all gated by the same three fields.

```json
{
  "mode": "any",
  "tests": [
    { "kind": "flag", "flagId": "f2", "op": "atLeast", "value": 3 },
    { "kind": "quest", "questId": "q1", "state": "ready" },
    { "kind": "item", "itemId": "i1", "op": "atLeast", "count": 1 }
  ]
}
```

A test about a flag:

| `op` | Ask |
| --- | --- |
| `is` | the flag holds this value |
| `not` | it holds anything else |
| `atLeast` | the number is this or more |
| `atMost` | the number is this or less |

A test about an errand has a `state`, one of `offered`, `active`, `ready`, `done`,
and holds when the errand is exactly there. `offered` is where every errand starts
— nobody has handed it out yet — so a gate that asks for it is a gate for the
beginning of the game.

A test about a thing in the bag has an `itemId`, a `count`, and the same four
comparisons a flag has, read against what the hero is really carrying:

```json
{ "kind": "item", "itemId": "i1", "count": 1, "op": "atLeast" }
```

`atLeast` is the one a key wants; `is` is the one a puzzle counts with, and
`atMost`/`not` are there because a bag holds a number and a number is asked the
same way everywhere. A thing that is not in the file is dropped when the file is
read, the way a flag is.

The story of a file written by hand advances by the first two and by nothing else,
under names that read like a sentence: `trama.<traguardo>`, `quest.<nome>`,
`gate.<nome>`, `npc.<nome>.fase`, `item.<nome>.raccolto`. They are flags, and the
engine reads them as flags; the dot is a courtesy to the person reading the file.

`mode` is `all` (every test has to pass) or `any` (one is enough). A gate with no
tests is open, always: that is how a conversation written before the flags existed
keeps working, and why most answers carry no gate at all. Three tests at most: past
that it is a rule of the world, not a condition on one thing.

A test written before errands could be asked about has no `kind`; it is read as a
test about a flag, so every file of every earlier version keeps opening. A test
that names a flag, an errand or an item that is not in the file is dropped when
the file is read, together with the rest of its gate.

Values are compared as a person would: a `number` flag against a number, an `on`
flag against `true` or `false`, a `text` flag against a word, exactly, capitals
included. A yes counts as one when a number is asked of it, so `atLeast: 1` on a
switch is a legitimate question.

## The effects

| `kind` | Fields | What it does |
| --- | --- | --- |
| `flag` | `flagId`, `op` (`set`, `add`, `unset`), `value` | writes, counts or clears a flag |
| `give` | `itemId`, `count` | puts items in the bag, one entry per kind |
| `take` | `itemId`, `count` | takes them away, silently if there are fewer |
| `quest` | `questId`, `step` (`offer`, `advance`, `finish`) | moves an errand |
| `scene` | `sceneId` | starts a scene, which takes the screen |
| `money` | `currencyId`, `delta` | adds to a purse, never below zero |

`add` on an `on` flag flips it, on a `number` flag counts up (a negative value
counts down), and on a `text` flag does nothing. A finished errand never reopens:
`offer` on a quest that is done is ignored. An effect that names something that is
not in the world any more — an item that was deleted, a scene that was renamed — is
dropped when the file is read, rather than kept broken.

An answer that starts a scene hands the screen over: the rest of the answer waits
for the scene to finish.

## Things that are not there yet

A character carries a gate of its own, `visibleIf`, with the same shape as the one
above. An empty gate means the thing is always on the map, which is what almost
every character in a file has.

```json
{
  "id": "p7",
  "kind": "chest",
  "x": 12,
  "y": 4,
  "gives": { "itemId": "i1", "currencyId": null, "count": 1 },
  "visibleIf": {
    "mode": "all",
    "tests": [{ "kind": "quest", "questId": "q1", "state": "active" }]
  }
}
```

While that gate is shut the character is not drawn, does not block the way
(`canStand` skips it), cannot be talked to (`inFrontOf` skips it) and gives
nothing, because everything a thing of the map does starts from the same question.
One exception, on purpose: while a cutscene plays, `isVisible` answers yes — the
scene is in charge of the screen, and a dream may show a door before it exists.

Two things come with it. The editor draws a waiting character faint with a dotted
cell, so it stays editable; and the story map gives it a card of kind `prop`, with
the gate it waits for drawn as a `read` arrow and the card closed by the walk when
the gate is shut.

## Scenes are places

A game is a list of scenes, and each scene is a place: its map, its people, its
doors and its named areas. The editor paints one at a time and keeps the id of that
one in `activePlaceId`; the game keeps the id of the one the hero is in, in the save
and in the live state, which is why a door can leave for another scene. An interior
is a place like any other: a house, a cellar, the deck of a ship are scenes of their
own, and the door that opens onto one carries a `placeId` like any other door.
`activePlaceId` is only the scene the editor has open: a new game begins in the
place the hero is drawn in, whichever scene that id names, and *Play from here*
in the editor is the one command that starts elsewhere.

```json
{
  "activePlaceId": "p1",
  "places": [
    {
      "id": "p1",
      "name": "The village",
      "map": { "cols": 20, "rows": 15, "ground": [0, 0, 0] },
      "characters": [{ "id": "hero", "kind": "hero", "x": 6, "y": 8 }],
      "portals": [
        {
          "id": "g1",
          "kind": "door",
          "col": 4,
          "row": 2,
          "toCol": 1,
          "toRow": 3,
          "placeId": "p2",
          "condition": {
            "mode": "all",
            "tests": [{ "kind": "item", "itemId": "i1", "op": "atLeast", "count": 1 }]
          },
          "lines": ["The key turns, and the gate gives."]
        }
      ]
    },
    { "id": "p2", "name": "The cave", "map": { "cols": 12, "rows": 10, "ground": [0, 0, 0] }, "characters": [] }
  ]
}
```

Three rules are worth knowing before writing one by hand:

- **An id is a fact.** `p1`, `p7` and so on are what doors, saves and `activePlaceId`
  point at. A name is only ever read by a person and can change whenever.
- **A portal lands in a scene, at a cell.** `placeId` names the scene it opens into
  and `toCol`/`toRow` the cell of arrival on that scene's map. The one kind that may
  name the scene it stands in is the teleport circle, which is how one map gets a
  second way in; a `placeId` that names no scene of the file, or the scene the portal
  itself stands in, is read back as `null`, which means the scene it stands in — the
  harmless reading of a broken line.
- **A portal may carry a gate.** `condition` is the same gate a prop, an answer and
  a chain's end use, and a portal without one is open — which is what every door of
  every earlier version is. While it does not hold, the hero does not travel: the
  door reads its `lines`, one per press in order, and *"It does not open."* stands
  in when there are none. A refusal takes nothing, moves nobody and plays no
  arrival scene, and an `edge` portal refuses in exactly the same words as a door
  in a wall, because it is the same gate.
- **A file written before scenes existed still opens.** If there is no `places` list,
  the `map`, `characters` and `portals` at the top of the file become the first scene,
  named *New scene*, and `activePlaceId` is filled in. Nothing is lost, and saving the
  file again writes it in the new shape.

There are no rooms inside a scene. A scene is one map, and the camera follows the
hero over it without being confined to anything: where the map ends the picture ends,
and the background shows through, so a narrow scene in a wide window carries a margin
instead of invented ground. A place with four walls is a scene of its own, reached by
a door that names it.

### What a scene writes

A scene is a list of steps, and one of them writes the state of the story instead
of the screen. It is a step of any cutscene, in the same list as *Say* and *Wait*,
and it carries **one effect — the same `Effect` the answers of a conversation
carry**, so there is no second vocabulary for "the scene changed something":

```json
{ "kind": "effect", "effect": { "kind": "flag", "flagId": "trama.ponte", "op": "set", "value": true } }
{ "kind": "effect", "effect": { "kind": "give", "itemId": "i1", "count": 1 } }
{ "kind": "effect", "effect": { "kind": "quest", "questId": "q1", "step": "finish" } }
```

The game reads it with the very function an answer uses (`applyEffect`), so the
six effects of the table above are all of it: a flag written, counted or cleared, a
thing given or taken, an errand offered, moved on or finished, the purse, another
scene. A step whose effect names a flag, a thing, an errand, a coin or a scene the
file does not have is dropped when the file is read, and deleting a flag takes the
steps that wrote it with it.

This is the step that lets a cutscene advance the story: before it existed a scene
could show everything and change nothing, and a flag could only be written by
answering a question.

### The pages of the journal

A journal is not only a list of errands. `journal.pages` is the book the player
carries: each page is a title, the gate that says when it is there, and the beats
that are read, in order.

```json
{
  "journal": {
    "enabled": true,
    "badge": true,
    "pages": [
      {
        "id": "diario-sc-c1",
        "title": "Grisbino e i suoi amici",
        "when": {
          "mode": "all",
          "tests": [{ "kind": "flag", "flagId": "trama.atto1", "op": "is", "value": true }]
        },
        "lines": [
          { "who": "Grisbino", "text": "Io so prendere i topi meglio di chiunque, ma la notte sogno le note basse." },
          { "who": "Alex", "text": "Io ci metto la chitarra elettrica e i pedalini magici." }
        ]
      }
    ]
  }
}
```

- **`when` is the gate of the whole app.** A page is there only while its
  condition holds, exactly as a prop appears, a door opens and a line of the
  album is unlocked. An empty gate means from the first minute, and a test that
  names a flag, an errand or a thing the file does not have is dropped when the
  file is read, like a test of a door.
- **`lines` is a `say` step without the scene around it**: `who` speaks, `text`
  is what they say. The journal draws the title and then the beats in order; a
  passage longer than the box is read a page at a time with the same `freeArea`
  and `paginate` a long dialogue uses, so nothing goes behind the bar and
  nothing is cut.
- **A page is read by id.** `journalRead` in the save remembers the entries the
  player has opened the journal on, and the badge in the top bar is drawn while
  one of them is not in that list. Opening the journal marks every entry it
  shows as read, so the star goes away and never comes back for the same page;
  a page whose gate opens later is new again.
- **The badge is a permission.** `journal.badge` is off unless it is written:
  a world that never writes a page is a world that should not promise one. When
  it is on, a small book with a gold star sits at the right end of the strip at
  the top, never over the hearts; the strip is there even in a world whose rules
  show no hearts, so the world does not move when the star comes and goes.

The editor's *Rules → Time* shows how many pages a world carries and lets the
author turn the badge on; the pages themselves are written in the file, because
they are the book and a book is not painted.

### A place writes on arrival

A scene step is not the only way to write the state of the world. `onEnter` on a
place is a list of effects the world applies when the hero arrives, with no
scene, no line and nothing for a door to carry:

```json
{
  "id": "p2",
  "name": "The harbour",
  "onEnter": [
    { "kind": "flag", "flagId": "trama.atto2", "op": "set", "value": true },
    { "kind": "flag", "flagId": "musk.nome", "op": "set", "value": true }
  ]
}
```

It is the same `Effect` an answer and an `effect` step carry — the six kinds are
all of it — and it runs once per entry, at the landing of the trip, with a fade
and without one: after `land` and before the arrival scene a portal may name. A
new game that begins in the place enters it too, and writes the same list before
the introduction speaks; a loaded game does not, because the save already
carries what the arrival wrote. The effects change the story, so the save the
landing wrote is written again once they have run. A place that has to say who
is in the map, which act is closed or which milestone is lit says it here; the
doors of the file go back to carrying nothing at all.

As with a scene step, an effect that names a flag, a thing, an errand, a coin or
a scene the file does not have is dropped when the file is read; deleting a flag
takes it out of the arrival too; and the checks count a flag written here as
written. A new place starts with an empty list, and a file written before the
field existed opens with every place writing nothing on arrival.

## Areas with a name

A zone is a named rectangle of a scene: the road, the wood, the square. It carries
nothing and it changes nothing — the ground under it stays exactly what it was. Its
whole job is to be announced: when the hero walks into one that is not the one they
were in, the game shows its name on a small panel at the top of the screen.

```json
{
  "zones": [
    { "id": "z1", "name": "The village green", "col": 1, "row": 1, "cols": 39, "rows": 24, "ink": 1 },
    { "id": "z2", "name": "The pond", "col": 4, "row": 17, "cols": 11, "rows": 5, "ink": 0 }
  ],
  "rules": { "zoneCard": { "enabled": true, "seconds": 3 } }
}
```

Two rules make them behave, and both are there so a maker never has to cut an area
around another one:

- **the smallest area wins.** Zones may overlap and one may sit inside another: the
  pond is inside the green above, and standing on the pond says "The pond". Two
  zones over exactly the same cells are two names for one place, so only the first
  can ever come up, and the checks say so instead of leaving it to be noticed.
- **the name is announced once.** Walking out of an area says nothing, and standing
  still says nothing: the name goes up when the area changes, stays for `seconds`
  (one to five), and goes away on its own. A saved game remembers which area the
  hero is in, so loading does not announce where they already were.

`ink` is a position in the six colours of the editor's zone tool, nothing more: it
is not read by the game.

## Where a thing may walk

A character carries its own rule about ground, and it is the character's, not the
world's:

```json
{ "id": "p3", "kind": "boat", "x": 4, "y": 9, "moves": "water", "ride": { "speed": 2, "floats": true } }
```

| `moves` | Means |
| --- | --- |
| `land` | water is a wall for it, whatever the water rule says |
| `water` | dry ground is a wall for it |
| `both` | on land and in the water: the rule of the world decides (the default) |
| `still` | it never moves: it is furniture, and nobody can ride it |

`both` is what every character written before this existed means, so old files
behave exactly as they did. The rule bites in three places: the hero walking (and
the mount's rule, not the hero's, while they are riding), the action key in front
of something with a saddle, and the checks — a body standing on ground it cannot
walk on, a saddle on a thing that never moves, a hero whose rule and the world's
water rule cannot both hold.

## What the save remembers

```json
{
  "version": 2,
  "placeId": "p1",
  "hero": { "x": 6.5, "y": 8.75, "direction": "down" },
  "flags": { "f1": true, "f2": 3, "f3": "Ada" },
  "usedChoices": ["c1"],
  "journalRead": ["diario-sc-c1"]
}
```

The scene comes first: a save that names a scene sends the game there before
anything else is measured, because the ground the hero is clamped to is that one. A
save from before scenes existed has no `placeId` and simply keeps the scene the game
is already in.

On load every flag goes back to the value it was born with, and only then takes
what the save remembers — and only when the type still matches. A flag of a version
that no longer exists is forgotten, and a flag added in a later version starts
where the world says it starts. `usedChoices` is capped at five hundred entries,
which is more answers than a game of this size has.

`journalRead` is the memory of the journal: the ids of the entries the player
has opened it on, capped at a thousand. A save written before the journal had a
memory has no field, and reads as a book nobody has opened — the badge appears
once, honestly, the next time there is something new.

A world with the farm on writes five more fields, all optional, because a game
without a farm never fills them:

```json
{
  "day": 13,
  "energy": 22,
  "crops": { "p1:4,6": { "seedId": "i3", "itemId": "i1", "grown": 1, "watered": 13 } },
  "tilled": ["p1:4,6", "p1:5,6"],
  "home": { "placeId": "p2", "x": 7, "y": 1 }
}
```

`day` counts the mornings from the first one; `crops` holds what stands in the
ground, how many days it has grown and the day it was last watered; `tilled` is
every cell a hoe has turned; `home` is the floor beside the bed the hero last
slept in, and the place a faint wakes them up. A crop whose scene or item no
longer exists is dropped on load, so a saved field never asks for something the
world has forgotten.

## The map of the story

Nothing in the file describes the story map: it is derived, every time, from what
is already written. `src/shared/trame.ts` builds it and `src/shared/graph.ts` places
it, and both are pure functions with tests of their own.

The cards are the people who speak or give an errand (`c:<characterId>`), the nodes
of their conversations (`n:<conversationId>:<nodeId>`), the flags (`f:<flagId>`),
the errands (`q:<questId>`), the scenes a person can watch (`s:<sceneId>`; battle
scenes stay out) and the props — characters that hold something or wait for a gate
(`prop`, same `c:` key). The arrows are the answers that lead somewhere (`flow`),
the effects that write something (`effect`) and the gates that ask about something
(`read`). No new field is needed to draw it, which is why the map cannot disagree
with the game.

Two questions are asked of that graph:

- **what does this card touch** — the flags, errands and scenes it writes, and the
  nodes that read them;
- **who never sees this answer** — one walk from the people who start a story, with
  a set of flags taken as given: an answer whose gate is closed is not taken, and
  what it led to is not reached. Scenes start a walk of their own, because a portal
  can start one and portals are not on this map.

## The checks that watch the story

`checkProject` reports these things about a story, as warnings:

| Key | Says |
| --- | --- |
| `flag-unread` | a flag is never read by a gate, so nothing depends on it |
| `flag-unwritten` | a flag is never set, so it keeps the value it was born with |
| `flag-not-number` | a number is asked of a flag that holds yes or no |
| `node-unreachable` | a node nobody jumps to |
| `two-in-a-cell` | two characters stand in the same cell |
| `hero-hidden` | a condition on the hero, who is always on the map |
| `portal-orphan-gate` | a door waits for a flag, an errand or a thing the file does not have, so it never opens |

A gate is a gate wherever it is written, so every check reads the gates of the
conversations, the characters, the portals, the pages of the journal and the
chains through the one walk `forEachGate` makes, rather than through a list
written a second time. A flag written by a scene step counts as written, because
a cutscene that writes a flag is the answer to "who writes this?" — and so does a
flag written by the `onEnter` of a place, which is the same promise made on
arrival.

None of them stops the game. A flag written for a chapter not built yet is a
promise, not a mistake, and the checks are there to be read, not obeyed.
