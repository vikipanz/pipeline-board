import { createServer } from 'node:http'

const port = Number(process.env.PORT || 3001)
const stages = new Set(['lead', 'qualified', 'proposal', 'negotiation'])

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(body))
}

const server = createServer((request, response) => {
  if (request.method === 'GET' && request.url === '/api/health') {
    sendJson(response, 200, { ok: true })
    return
  }

  if (request.method !== 'POST' || request.url !== '/api/deals/stage') {
    sendJson(response, 404, { error: 'Route not found' })
    return
  }

  let body = ''
  request.on('data', chunk => {
    body += chunk
    if (body.length > 16_384) {
      sendJson(response, 413, { error: 'Request body is too large' })
      request.destroy()
    }
  })
  request.on('end', () => {
    let payload
    try {
      payload = JSON.parse(body)
    } catch {
      sendJson(response, 400, { error: 'Request body must be valid JSON' })
      return
    }

    if (typeof payload !== 'object' || payload === null || Array.isArray(payload)
      || typeof payload.id !== 'string' || payload.id.length > 80 || !stages.has(payload.stage)) {
      sendJson(response, 400, { error: 'A valid deal id and pipeline stage are required' })
      return
    }
    if (payload.simulateFailure === true) {
      sendJson(response, 503, { error: 'Demo server rejected the move. Try again with Test rollback off.' })
      return
    }

    sendJson(response, 200, { ok: true, id: payload.id, stage: payload.stage })
  })
})

server.listen(port, () => {
  console.log(`Pipeline demo API listening on http://localhost:${port}`)
})
