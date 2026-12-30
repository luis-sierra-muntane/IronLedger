import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'

const scope = 'https://example.github.io/IronLedger/'
const code = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8')

function worker(fail = false) {
  const handlers = {}, stored = new Set(), steps = []
  const cache = {
    async addAll(requests) {
      if (fail) throw Error('offline')
      for (const req of requests) stored.add(req.url)
      steps.push('cached')
    },
    async match(req) { return stored.has(req.url) ? 'cached' : undefined }
  }
  const self = {
    registration: {scope},
    addEventListener(name, fn) { handlers[name] = fn },
    skipWaiting() { steps.push('activate') },
    clients: { claim() { steps.push('claim') } }
  }
  const caches = {
    async open(name) { stored.name = name; return cache },
    async keys() { return [stored.name, 'ironledger-' + scope + '-old', 'unrelated'] },
    async delete(name) { steps.push('removed ' + name) }
  }
  class RelativeRequest extends Request {
    constructor(path, options) { super(new URL(path, scope), options) }
  }
  runInNewContext(code, {self, caches, Request:RelativeRequest})
  const run = name => new Promise((resolve, reject) => {
    handlers[name]({waitUntil: promise => promise.then(resolve, reject)})
  })
  return {run, stored, steps, handlers}
}

test('the full runtime is cached under the Pages project path before activation', async () => {
  const {run, stored, steps, handlers} = worker()
  await run('install')
  await run('activate')
  assert.deepEqual(steps, ['cached','activate','removed ironledger-' + scope + '-old','claim'])
  const files = await readdir(new URL('../dist/', import.meta.url), {recursive:true,withFileTypes:true})
  for (const file of files) {
    if (!file.isFile() || file.name === 'sw.js' || file.name.endsWith('.txt')) continue
    const path = file.parentPath.endsWith('assets') ? 'assets/' + file.name : file.name
    assert.ok(stored.has(scope + path), 'Missing offline asset ' + path)
  }
  const served = await new Promise(resolve => handlers.fetch({request:new Request(scope),respondWith:resolve}))
  assert.equal(served,'cached')
})

test('a failed download leaves the last working release in control', async () => {
  const {run, steps} = worker(true)
  await assert.rejects(run('install'), /offline/)
  assert.deepEqual(steps, [])
})
