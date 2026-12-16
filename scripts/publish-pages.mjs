// Publishes the web editor on GitHub Pages, from the gh-pages branch.
//
// GitHub serves a Pages site either from a branch or from an Actions workflow.
// The workflow is the tidier of the two, but a file in .github/workflows/ can
// only be pushed by a token with the `workflow` scope, so the default road here
// is the branch: this script builds the site, writes it as one commit on
// gh-pages, and pushes that branch. Pages serves it at
// https://<owner>.github.io/<repo>/ within a minute.
//
//   npm run pages            build and publish
//   npm run pages -- --dry   build the commit, print it, push nothing
//
// The commit is built in a temporary index, so neither the working tree nor the
// history of the branch you are on is touched.

import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const site = join(root, 'out', 'renderer')
const dry = process.argv.includes('--dry')

function git(args, options = {}) {
  // A command run with `stdio: 'inherit'` prints for itself and gives no output
  // back, so the result may be null.
  const output = execFileSync('git', args, { cwd: root, encoding: 'utf8', ...options })
  return (output ?? '').trim()
}

/** Every file under `folder`, as paths relative to it, sorted. */
function listFiles(folder, inside = '') {
  const found = []
  for (const name of readdirSync(folder)) {
    if (name === '.git-index') continue
    const path = join(folder, name)
    const rest = inside ? `${inside}/${name}` : name
    if (statSync(path).isDirectory()) found.push(...listFiles(path, rest))
    else found.push(rest)
  }
  return found.sort()
}

function copyFolder(from, to) {
  mkdirSync(to, { recursive: true })
  for (const name of readdirSync(from)) {
    const source = join(from, name)
    const target = join(to, name)
    if (statSync(source).isDirectory()) copyFolder(source, target)
    else copyFileSync(source, target)
  }
}

// 1. The site itself.
console.log('Building the web editor…')
execFileSync('npm', ['run', 'web'], { cwd: root, stdio: 'inherit' })

// 2. A copy of it, with the file that tells Pages not to run Jekyll over it.
const staged = mkdtempSync(join(tmpdir(), 'lazy-pages-'))
copyFolder(site, staged)
writeFileSync(join(staged, '.nojekyll'), '')
const files = listFiles(staged)

// 3. One commit on gh-pages, built in an index of its own.
const index = join(staged, '.git-index')
const env = { ...process.env, GIT_INDEX_FILE: index }
git(['read-tree', '--empty'], { env })
for (const path of files) {
  const sha = git(['hash-object', '-w', join(staged, path)])
  git(['update-index', '--add', '--cacheinfo', `100644,${sha},${path}`], { env })
}
const tree = git(['write-tree'], { env })
const parent = (() => {
  try {
    // Silent on failure: before the first publish the branch does not exist, and
    // git says so on stderr as if something had gone wrong.
    return git(['rev-parse', '--verify', 'origin/gh-pages'], { stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    return null
  }
})()
const message = `The web editor, built from ${git(['rev-parse', '--short', 'HEAD'])}`
const commit = git(
  parent ? ['commit-tree', tree, '-p', parent, '-m', message] : ['commit-tree', tree, '-m', message]
)
console.log(`gh-pages: ${commit.slice(0, 7)} with ${files.length} files`)

if (dry) {
  console.log('--dry: nothing was pushed.')
  process.exit(0)
}

// 4. Onto the remote. The branch is a build output, so it is replaced rather
//    than merged: a file that no longer exists must disappear from the site.
git(['push', '--force', 'origin', `${commit}:refs/heads/gh-pages`], { stdio: 'inherit' })
console.log('Published: the site is live in a minute.')
