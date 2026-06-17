/**
 * db.js — Minimal real persistence layer using JSON files on disk.
 * No mock data baked into code. Every write goes to disk; every read comes from disk.
 * Swappable later for Postgres/MySQL without touching callers (same function signatures).
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'data')
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })

function file(name) { return path.join(DATA_DIR, `${name}.json`) }

function readTable(name) {
  const f = file(name)
  if (!fs.existsSync(f)) { fs.writeFileSync(f, '[]'); return [] }
  return JSON.parse(fs.readFileSync(f, 'utf-8'))
}

function writeTable(name, rows) {
  fs.writeFileSync(file(name), JSON.stringify(rows, null, 2))
}

export const db = {
  users:       { all: () => readTable('users'),       save: (rows) => writeTable('users', rows) },
  favorites:   { all: () => readTable('favorites'),   save: (rows) => writeTable('favorites', rows) },
  history:     { all: () => readTable('history'),     save: (rows) => writeTable('history', rows) },
  detections:  { all: () => readTable('detections'),  save: (rows) => writeTable('detections', rows) },
  playlists:   { all: () => readTable('playlists'),   save: (rows) => writeTable('playlists', rows) },
}
