import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from './app.js'

async function withServer(pool, run) {
  const server = createApp({
    pool,
    tokenSecret: 'test-secret-with-more-than-32-bytes',
  }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  try {
    await run(`http://127.0.0.1:${server.address().port}`)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

test('liveness does not depend on database availability', async () => {
  const pool = {
    async query() {
      throw new Error('database must not be queried for liveness')
    },
  }

  await withServer(pool, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health/live`)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { status: 'ok' })
  })
})

test('readiness returns success only when the database is reachable', async () => {
  await withServer({
    async query(statement) {
      assert.equal(statement, 'SELECT 1')
      return { rows: [{ '?column?': 1 }] }
    },
  }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health/ready`)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { status: 'ok' })
  })

  await withServer({
    async query() {
      throw new Error('database unavailable')
    },
  }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health/ready`)
    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), { error: 'An unexpected server error occurred.' })
  })
})
