// Zero-dependency development server. Only expose packaged files on the local computer.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const port = Number(process.argv[2] || 8080)
const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain'
}

createServer(async (req, res) => {
  const url = req.url.split('?')[0]
  const path = url === '/' ? '/index.html' : url
  if (!/^\/(assets\/)?[a-z0-9-]+\.[a-z0-9]+$/i.test(path) || !Object.hasOwn(types, extname(path))) {
    res.writeHead(404).end()
    return
  }
  try {
    const data = await readFile(new URL('./dist' + path, import.meta.url))
    res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-cache' })
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('IronLedger at http://127.0.0.1:' + port + '/'))
