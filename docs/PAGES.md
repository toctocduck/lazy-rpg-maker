# The web version on GitHub Pages

The editor runs in a browser from the same build the desktop app shows, with no
Electron and no server. This page is the address, how the site is published, what
the host allows, and what changes in a browser.

## The address

```
https://toctocduck.github.io/lazy-rpg-maker/
```

That is a **project site**: the files are served from the repository name as a
folder, not from the root of the domain. The build uses relative paths, so nothing
has to be configured for it.

## How it is published

Pages serves a site either **from a branch** or **from a workflow**. This
repository uses the branch, because a file in `.github/workflows/` can only be
pushed by a token with the `workflow` scope, and the tooling of the machine that
cuts these releases does not have it.

```sh
npm run pages            # build the web editor and push it to gh-pages
npm run pages -- --dry   # build the commit, print it, push nothing
```

`scripts/publish-pages.mjs` runs `npm run web`, copies `out/renderer` into a
temporary folder with an empty `.nojekyll` beside it, writes the whole folder as
one commit on `gh-pages` in an index of its own, and pushes that branch. The
branch is a build output, so it is replaced rather than merged: a file that no
longer exists has to disappear from the site. Publishing leaves the working tree
and the history of `master` untouched.

In the repository, set once:

**Settings → Pages → Build and deployment → Source: Deploy from a branch →
Branch: `gh-pages` / `(root)`**

### The workflow, when the token allows it

`docs/ci/pages-workflow.yml` is the same publish as a GitHub Actions workflow: on
every push to `master` it installs, builds, and deploys the folder as a Pages
artifact. To switch to it:

1. move it to `.github/workflows/pages.yml`;
2. `gh auth refresh -s workflow` (or push that file from an account that has the
   scope);
3. set **Settings → Pages → Source** to **GitHub Actions**.

The branch can then be deleted. Nothing else changes: the same folder is served
either way.

## What the host allows

| Limit | Value | In practice |
| --- | --- | --- |
| Published site | 1 GB | the whole editor is about 1.3 MB in 12 files |
| Bandwidth | 100 GB/month, soft | roughly 75 000 visits a month at 1.3 MB each |
| Builds | 10 an hour, soft | not counted when the site is built by a workflow |
| Server code | none | static files only: no uploads, no shared projects, no database |
| HTTP headers | not settable | the policy of the page stays the `<meta>` one in `index.html` |
| File size | 100 MB per file, hard | the largest file here is under a megabyte |
| Visibility | the site is public | on the free plan the repository must be public; this one is |

Pages serves files with the content type of their extension and forces HTTPS.
There is no rewriting and no redirect: the editor is one page, so it does not need
them.

## What changes in a browser

The editor is the same, with four differences that come from having no disk and no
native shell:

- **The work is kept in the browser.** The autosave lives in `localStorage` under
  this origin, so it survives a reload and disappears if the browser data is
  cleared or the address changes. *File → Export project…* writes the `.json` that
  is the real backup.
- **The list of recent projects is empty.** A browser has no folder to keep a list
  of files in, so the start window offers New project, Open project and the
  templates only.
- **Export is a download.** The game is written by the browser (or handed to the
  share sheet on a phone); there is no "show in folder".
- **The AI panel often cannot be embedded.** Duck.ai, chat.mistral.ai and
  claude.ai answer with `X-Frame-Options: SAMEORIGIN`, so the panel refuses the
  page and the link opens in a tab instead. The maker sends nothing either way.

The sampled instruments are the one thing that still travels: they are downloaded
from a CDN on request and kept in the browser, and a song falls back on the
oscillators when they are not there.

## Checking a publish

```sh
npm run pages -- --dry                       # the commit that would be pushed
git ls-remote --heads origin gh-pages        # what the branch says now
curl -I https://toctocduck.github.io/lazy-rpg-maker/
gh api repos/toctocduck/lazy-rpg-maker/pages/builds --jq '.[0].status'
```

A Pages build takes a minute. If the address answers `404`, the source setting is
wrong, or the first build has not run yet: `POST
/repos/{owner}/{repo}/pages/builds` starts one.
