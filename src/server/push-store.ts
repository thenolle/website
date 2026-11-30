import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export type Subscriber = { endpoint: string; p256dh: string; auth: string; locale: string }

export interface PushStore {
  upsert(subscriber: Subscriber): void
  remove(endpoint: string): void
  all(): Subscriber[]
  count(): number
  close(): void
}

export function openStore(file: string): PushStore {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new Database(file, { create: true })
  db.run('PRAGMA journal_mode = WAL')
  db.run('CREATE TABLE IF NOT EXISTS subscriptions (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, locale TEXT NOT NULL, created_at INTEGER NOT NULL)')
  const insert = db.prepare('INSERT INTO subscriptions (endpoint, p256dh, auth, locale, created_at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, locale = excluded.locale')
  const erase = db.prepare('DELETE FROM subscriptions WHERE endpoint = ?1')
  const list = db.query('SELECT endpoint, p256dh, auth, locale FROM subscriptions')
  const total = db.query('SELECT COUNT(*) AS n FROM subscriptions')
  return {
    upsert: (subscriber) => void insert.run(subscriber.endpoint, subscriber.p256dh, subscriber.auth, subscriber.locale, Date.now()),
    remove: (endpoint) => void erase.run(endpoint),
    all: () => list.all() as Subscriber[],
    count: () => (total.get() as { n: number }).n,
    close: () => db.close()
  }
}