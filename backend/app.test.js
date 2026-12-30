import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import jwt from 'jsonwebtoken'
import { createApp, parseAllowedEmails } from './app.js'

test('registration hashes passwords, login issues a session, and /me verifies it', async (context) => {
  const users = new Map()
  const pool = {
    async query(statement, values) {
      const sql = statement.replace(/\s+/g, ' ').trim().toLowerCase()
      if (sql.startsWith('insert into users')) {
        const user = { id: randomUUID(), email: values[0], password_hash: values[1] }
        users.set(user.email, user)
        return { rows: [{ id: user.id, email: user.email }] }
      }
      if (sql.startsWith('select id, email, password_hash from users')) {
        const user = users.get(values[0])
        return { rows: user ? [user] : [] }
      }
      if (sql.startsWith('select id, email from users')) {
        const user = [...users.values()].find((row) => row.id === values[0])
        return { rows: user ? [{ id: user.id, email: user.email }] : [] }
      }
      throw new Error(`Unexpected test query: ${sql}`)
    },
  }
  const server = createApp({ pool, tokenSecret: 'test-secret-with-more-than-32-bytes', frontendOrigin: 'http://localhost:5173' })
    .listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  context.after(() => new Promise((resolve) => server.close(resolve)))
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`

  const registration = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'Deployer@example.com', password: 'a-long-password-123' }),
  })
  assert.equal(registration.status, 201)
  const { user, token } = await registration.json()
  assert.equal(user.email, 'deployer@example.com')
  assert.ok(token)
  assert.notEqual(users.get(user.email).password_hash, 'a-long-password-123')

  const login = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'a-long-password-123' }),
  })
  assert.equal(login.status, 200)

  const profile = await fetch(`${baseUrl}/auth/me`, { headers: { authorization: `Bearer ${token}` } })
  assert.deepEqual(await profile.json(), { user })

  const rejected = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: 'null',
  })
  assert.equal(rejected.status, 400)
})

test('deployment detail API normalizes legacy status and stage values during compatibility', async (context) => {
  const userId = randomUUID()
  const deploymentId = randomUUID()
  const secret = 'test-secret-with-more-than-32-bytes'
  const pool = {
    async query(statement) {
      const sql = statement.replace(/\s+/g, ' ').trim().toLowerCase()
      if (sql.startsWith('select id, email from users')) return { rows: [{ id: userId, email: 'api@example.test' }] }
      if (sql.startsWith('select d.id, d.project_id')) {
        return {
          rows: [{
            id: deploymentId,
            project_id: randomUUID(),
            project_name: 'Compatibility project',
            branch: 'main',
            status: 'pushing',
            stage: 'pushing',
            stack: 'Node.js',
            image: null,
            live_url: null,
            error: null,
            author: 'api@example.test',
            created_at: new Date('2025-01-01T00:00:00Z'),
            updated_at: new Date('2025-01-01T00:00:00Z'),
          }],
        }
      }
      if (sql.startsWith('select id, level as type')) return { rows: [] }
      throw new Error(`Unexpected test query: ${sql}`)
    },
  }
  const server = createApp({ pool, tokenSecret: secret }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  context.after(() => new Promise((resolve) => server.close(resolve)))
  const token = jwt.sign({ sub: userId, email: 'api@example.test' }, secret, { expiresIn: '12h' })
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/deployments/${deploymentId}`, {
    headers: { authorization: `Bearer ${token}` },
  })
  assert.equal(response.status, 200)
  const { deployment } = await response.json()
  assert.equal(deployment.status, 'PUSHING_IMAGE')
  assert.equal(deployment.stage, 'PUSHING_IMAGE')
})

test('settings persist profile and notifications and API keys authenticate without exposing stored secrets', async (context) => {
  const userId = randomUUID()
  const secret = 'test-secret-with-more-than-32-bytes'
  const profiles = new Map([[userId, { fullName: 'Deploy User', email: 'deploy@example.com' }]])
  const notifications = new Map([[userId, {
    deploySuccess: true,
    deployFailed: true,
    podCrash: true,
    weeklyReport: false,
  }]])
  const apiKeys = new Map()
  const pool = {
    async query(statement, values = []) {
      const sql = statement.replace(/\s+/g, ' ').trim().toLowerCase()
      if (sql.startsWith('select id, email from users')) {
        return { rows: [{ id: userId, email: profiles.get(userId).email }] }
      }
      if (sql.startsWith('select full_name, email from users')) {
        return { rows: [{ full_name: profiles.get(values[0]).fullName, email: profiles.get(values[0]).email }] }
      }
      if (sql.startsWith('update users set full_name')) {
        profiles.set(values[0], { fullName: values[1], email: values[2] })
        return { rows: [{ full_name: values[1], email: values[2] }] }
      }
      if (sql.startsWith('select notification_preferences from users')) {
        return { rows: [{ notification_preferences: notifications.get(values[0]) }] }
      }
      if (sql.startsWith('update users set notification_preferences')) {
        const updated = { ...notifications.get(values[0]), ...JSON.parse(values[1]) }
        notifications.set(values[0], updated)
        return { rows: [{ notification_preferences: updated }] }
      }
      if (sql.startsWith('insert into api_keys')) {
        const row = {
          id: randomUUID(),
          name: values[1],
          token_hash: values[2],
          token_prefix: values[3],
          token_last_four: values[4],
          created_at: new Date().toISOString(),
          last_used_at: null,
          revoked_at: null,
        }
        apiKeys.set(row.id, row)
        return { rows: [row] }
      }
      if (sql.startsWith('select id, name, token_prefix, token_last_four, created_at, last_used_at from api_keys')) {
        return { rows: [...apiKeys.values()].filter((row) => row.revoked_at === null) }
      }
      if (sql.startsWith('update api_keys set revoked_at')) {
        const row = apiKeys.get(values[0])
        if (row && values[1] === userId) row.revoked_at = new Date().toISOString()
        return { rows: row && values[1] === userId ? [row] : [] }
      }
      if (sql.startsWith('select id, user_id from api_keys where token_hash')) {
        const row = [...apiKeys.values()].find((key) => key.token_hash === values[0] && key.revoked_at === null)
        return { rows: row ? [{ id: row.id, user_id: userId }] : [] }
      }
      if (sql.startsWith('update api_keys set last_used_at')) return { rows: [] }
      throw new Error(`Unexpected test query: ${sql}`)
    },
  }
  const server = createApp({ pool, tokenSecret: secret }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  context.after(() => new Promise((resolve) => server.close(resolve)))
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`
  const token = jwt.sign({ sub: userId, email: 'deploy@example.com' }, secret, { expiresIn: '12h' })
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' }

  const profileUpdate = await fetch(`${baseUrl}/settings/profile`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fullName: 'Updated User', email: 'updated@example.com' }),
  })

  test('serves the React app for client routes without swallowing unknown API routes', async (context) => {
    const clientDirectory = await mkdtemp(path.join(os.tmpdir(), 'deployhub-client-test-'))
    await writeFile(path.join(clientDirectory, 'index.html'), '<html>DeployHub</html>')
    context.after(() => rm(clientDirectory, { recursive: true, force: true }))

    const server = createApp({
      pool: { async query() { return { rows: [] } } },
      tokenSecret: 'test-secret-with-more-than-32-bytes',
      clientDirectory,
    }).listen(0, '127.0.0.1')
    await new Promise((resolve) => server.once('listening', resolve))
    context.after(() => new Promise((resolve) => server.close(resolve)))
    const baseUrl = `http://127.0.0.1:${server.address().port}`

    const page = await fetch(`${baseUrl}/projects`)
    assert.equal(page.status, 200)
    assert.match(await page.text(), /DeployHub/)

    const missingApiRoute = await fetch(`${baseUrl}/api/does-not-exist`)
    assert.equal(missingApiRoute.status, 404)
    assert.deepEqual(await missingApiRoute.json(), { error: 'Route not found.' })
  })
  assert.equal(profileUpdate.status, 200)
  assert.deepEqual((await profileUpdate.json()).profile, {
    fullName: 'Updated User',
    email: 'updated@example.com',
  })

  const preferenceUpdate = await fetch(`${baseUrl}/settings/notifications`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ preferences: { weeklyReport: true } }),
  })
  assert.equal(preferenceUpdate.status, 200)
  assert.deepEqual((await preferenceUpdate.json()).preferences, {
    deploySuccess: true,
    deployFailed: true,
    podCrash: true,
    weeklyReport: true,
  })

  const keyResponse = await fetch(`${baseUrl}/settings/api-keys`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: 'Build pipeline' }),
  })
  assert.equal(keyResponse.status, 201)
  const { apiKey } = await keyResponse.json()
  assert.match(apiKey.key, /^dh_live_[A-Za-z0-9_-]+$/)
  assert.ok([...apiKeys.values()].every((row) => row.token_hash !== apiKey.key))

  const keyProfile = await fetch(`${baseUrl}/auth/me`, {
    headers: { authorization: `Bearer ${apiKey.key}` },
  })
  assert.equal(keyProfile.status, 200)
  assert.equal((await keyProfile.json()).user.id, userId)

  const keyList = await fetch(`${baseUrl}/settings/api-keys`, { headers })
  const listedKeys = (await keyList.json()).apiKeys
  assert.equal(listedKeys.length, 1)
  assert.equal(listedKeys[0].name, 'Build pipeline')
  assert.equal(listedKeys[0].maskedKey.endsWith(apiKey.key.slice(-4)), true)

  const keyDelete = await fetch(`${baseUrl}/settings/api-keys/${apiKey.id}`, {
    method: 'DELETE',
    headers,
  })
  assert.equal(keyDelete.status, 204)
  const revokedKeyProfile = await fetch(`${baseUrl}/auth/me`, {
    headers: { authorization: `Bearer ${apiKey.key}` },
  })
  assert.equal(revokedKeyProfile.status, 401)
})

test('parseAllowedEmails treats an empty value as no restriction and normalises case', () => {
  assert.equal(parseAllowedEmails(undefined), null)
  assert.equal(parseAllowedEmails(' , '), null)
  assert.deepEqual([...parseAllowedEmails(' A@Example.com, b@example.com ')], ['a@example.com', 'b@example.com'])
})

test('allowed-emails list blocks other sign-ups and deployments', async (context) => {
  const users = new Map()
  const pool = {
    async query(statement, values) {
      const sql = statement.replace(/\s+/g, ' ').trim().toLowerCase()
      if (sql.startsWith('insert into users')) {
        const user = { id: randomUUID(), email: values[0], password_hash: values[1] }
        users.set(user.email, user)
        return { rows: [{ id: user.id, email: user.email }] }
      }
      if (sql.startsWith('select id, email from users') || sql.startsWith('select email from users')) {
        const user = [...users.values()].find((row) => row.id === values[0])
        return { rows: user ? [{ id: user.id, email: user.email }] : [] }
      }
      throw new Error(`Unexpected test query: ${sql}`)
    },
  }
  const secret = 'test-secret-with-more-than-32-bytes'
  const open = createApp({ pool, tokenSecret: secret, deployAllowedEmails: null }).listen(0, '127.0.0.1')
  const limited = createApp({ pool, tokenSecret: secret, deployAllowedEmails: parseAllowedEmails('owner@example.com') }).listen(0, '127.0.0.1')
  await Promise.all([open, limited].map((server) => new Promise((resolve) => server.once('listening', resolve))))
  context.after(() => Promise.all([open, limited].map((server) => new Promise((resolve) => server.close(resolve)))))
  const openUrl = `http://127.0.0.1:${open.address().port}/api`
  const limitedUrl = `http://127.0.0.1:${limited.address().port}/api`
  const post = (url, body, headers = {}) => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })

  const stranger = await post(`${limitedUrl}/auth/register`, { email: 'stranger@example.com', password: 'a-long-password-123' })
  assert.equal(stranger.status, 403)
  assert.equal(users.size, 0)

  const owner = await post(`${limitedUrl}/auth/register`, { email: 'Owner@example.com', password: 'a-long-password-123' })
  assert.equal(owner.status, 201)

  const earlier = await post(`${openUrl}/auth/register`, { email: 'earlier@example.com', password: 'a-long-password-123' })
  const { token } = await earlier.json()
  const blocked = await post(`${limitedUrl}/projects/${randomUUID()}/deployments`, {}, { authorization: `Bearer ${token}` })
  assert.equal(blocked.status, 403)
})

test('password reset sends one link, changes the password once and hides unknown emails', async (context) => {
  const userId = randomUUID()
  const tokens = new Map()
  const sent = []
  let passwordHash = 'old-hash'
  const pool = {
    async query(statement, values) {
      const sql = statement.replace(/\s+/g, ' ').trim().toLowerCase()
      if (sql.startsWith('select id from users')) return { rows: values[0] === 'known@example.com' ? [{ id: userId }] : [] }
      if (sql.startsWith('insert into password_reset_tokens')) {
        tokens.set(values[0], values[1])
        return { rows: [{ token_hash: values[0] }] }
      }
      if (sql.startsWith('with used as')) {
        if (!tokens.delete(values[0])) return { rows: [] }
        passwordHash = values[1]
        return { rows: [{ id: userId }] }
      }
      if (sql.startsWith('delete from password_reset_tokens')) return { rows: [] }
      throw new Error(`Unexpected test query: ${sql}`)
    },
  }
  const mailer = { async sendPasswordReset(email, token) { sent.push({ email, token }) } }
  const server = createApp({ pool, mailer, tokenSecret: 'test-secret-with-more-than-32-bytes' }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  context.after(() => new Promise((resolve) => server.close(resolve)))
  const post = (path, body) => fetch(`http://127.0.0.1:${server.address().port}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

  const unknown = await post('forgot-password', { email: 'nobody@example.com' })
  const known = await post('forgot-password', { email: 'Known@example.com' })
  assert.equal(unknown.status, 200)
  assert.equal(known.status, 200)
  assert.deepEqual(await unknown.json(), await known.json())
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.equal(sent.length, 1)
  assert.equal(sent[0].email, 'known@example.com')
  assert.ok(!tokens.has(sent[0].token), 'only a hash of the token is stored')

  assert.equal((await post('reset-password', { token: sent[0].token, password: 'short' })).status, 400)
  assert.equal((await post('reset-password', { token: sent[0].token, password: 'a-new-password-123' })).status, 204)
  assert.notEqual(passwordHash, 'old-hash')
  assert.equal((await post('reset-password', { token: sent[0].token, password: 'another-password-123' })).status, 400)
})

test('password reset stays off until email is configured', async (context) => {
  const server = createApp({ pool: {}, mailer: null, tokenSecret: 'test-secret-with-more-than-32-bytes' }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  context.after(() => new Promise((resolve) => server.close(resolve)))
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'known@example.com' }),
  })
  assert.equal(response.status, 503)
})
