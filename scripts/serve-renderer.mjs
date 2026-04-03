import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const host = '127.0.0.1'
const port = 4173
const root = join(process.cwd(), 'out', 'renderer')

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', `http://${host}:${port}`)
    const requestedPath = url.pathname === '/' ? '/index.html' : url.pathname
    const safePath = normalize(requestedPath).replace(/^\.\.(\/|\\|$)+/, '')
    const filePath = join(root, safePath)
    const body = await readFile(filePath)
    response.writeHead(200, {
      'Content-Type':
        contentTypes[extname(filePath)] || 'application/octet-stream'
    })
    response.end(body)
  } catch {
    response.writeHead(404)
    response.end('Not found')
  }
})

server.listen(port, host, () => {
  process.stdout.write(`renderer server listening on http://${host}:${port}\n`)
})
