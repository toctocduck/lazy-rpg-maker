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
  "version": 11,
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
plot line it belongs to. A chain is a name and a colour and nothing more, and a
`chainId` that names a chain that is not in `chains` is dropped when the file is
read — a promise about a thread nobody wrote is worse than no thread at all.

```json
"chains": [{ "id": "k1", "name": "The old key", "colour": "#e69f00" }]
```

The colours are a fixed palette of nine (Okabe-Ito, adapted for a dark screen):
`#e69f00`, `#56b4e9`, `#009e73`, `#f0e442`, `#cc79a7`, `#d55e00`, `#9c8cf0`,
`#4fd1c5`, `#c8d14b`. Anything else in `colour` becomes the next free one of the
palette rather than a line nobody can see.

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

```json
{ "mode": "any", "tests": [{ "flagId": "f2", "op": "atLeast", "value": 3 }] }
```

| `op` | Ask |
| --- | --- |
| `is` | the flag holds this value |
| `not` | it holds anything else |
| `atLeast` | the number is this or more |
| `atMost` | the number is this or less |

`mode` is `all` (every test has to pass) or `any` (one is enough). A gate with no
tests is open, always: that is how a conversation written before the flags existed
keeps working, and why most answers carry no gate at all.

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

## What the save remembers

```json
{
  "version": 2,
  "flags": { "f1": true, "f2": 3, "f3": "Ada" },
  "usedChoices": ["c1"]
}
```

On load every flag goes back to the value it was born with, and only then takes
what the save remembers — and only when the type still matches. A flag of a version
that no longer exists is forgotten, and a flag added in a later version starts
where the world says it starts. `usedChoices` is capped at five hundred entries,
which is more answers than a game of this size has.

## The map of the story

Nothing in the file describes the map: it is derived, every time, from what is
already written. `src/shared/trame.ts` builds it and `src/shared/graph.ts` places
it, and both are pure functions with tests of their own.

The cards are the people who speak or give an errand (`c:<characterId>`), the nodes
of their conversations (`n:<conversationId>:<nodeId>`), the flags (`f:<flagId>`),
the errands (`q:<questId>`) and the scenes a person can watch (`s:<sceneId>`;
battle scenes stay out). The arrows are the answers that lead somewhere (`flow`),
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

`checkProject` reports four things about a story, as warnings:

| Key | Says |
| --- | --- |
| `flag-unread` | a flag is never read by a choice, so nothing depends on it |
| `flag-unwritten` | a flag is never set, so it keeps the value it was born with |
| `flag-not-number` | a number is asked of a flag that holds yes or no |
| `node-unreachable` | a node nobody jumps to |

None of them stops the game. A flag written for a chapter not built yet is a
promise, not a mistake, and the checks are there to be read, not obeyed.
