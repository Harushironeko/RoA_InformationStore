// VRChat ワールド（Plot_OverDose_OverRide）のモジュールデータを、String Loading で読む決まった枠に置く。
// 入力は ALCHE の Firestore（modules/data）を公式サイトの書き出しがそのまま写したもの（https://vrcroa.net/data/modules.json）。
// 形式は C:\Plot_OverDose_OverRide\ModuleData\FORMAT.md の「ワールドへの配信」。
//   <out>/prod/・<out>/test/ に index.json（目次）と data-0.json 〜 data-7.json。版 N は data-(N mod 8).json
// GitHub Pages は毎回サイト全体を置き換えるので、配信中の枠を取ってきて、新しい版の枠だけを書き換える。
// modules.js は ALCHE の src/modules.js の写し（あちらを変えたら写し直す）
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { channelFile, CHANNELS, SCHEMA_VERSION } from './modules.js'

export const SLOTS = 8

// doc: Firestore の内容（無ければ null。そのときは配信中のものをそのまま残す）
// live: 配信中の { index, files: { 'data-3.json': 中身 } }（無ければ null）
export function buildChannel(doc, channel, live = null) {
  const slots = Array.from({ length: SLOTS }, (_, i) => live?.index?.slots?.[i] ?? 0)
  const files = Object.fromEntries(slots.flatMap((v, i) => (v ? [[`data-${i}.json`, live.files[`data-${i}.json`]]] : [])))
  if (!doc) return { changed: false, files: live ? { ...files, 'index.json': JSON.stringify(live.index) } : {} }
  const file = channelFile(doc, channel)
  const version = file.dataVersion
  if (!(version > 0)) throw new Error(`${channel} の dataVersion がありません`)
  // 同じ版がもう枠に入っていれば書き換えない（番号を増やさずに中身を変えない決まり）
  if (slots[version % SLOTS] !== version) {
    slots[version % SLOTS] = version
    files[`data-${version % SLOTS}.json`] = JSON.stringify(file)
  }
  const index = { schemaVersion: SCHEMA_VERSION, channel, latest: version, updatedAt: file.updatedAt, slots }
  return { changed: JSON.stringify(index) !== JSON.stringify(live?.index ?? null), files: { ...files, 'index.json': JSON.stringify(index) }, file }
}

// charset: ワールドのフォントに入っている文字。文章に出てくる字のうち、無い字を返す（薬品・エフェクト・いきなり強いセットなど、版などの見出し以外すべて）
export function missingGlyphs(file, charset) {
  const texts = []
  const { schemaVersion, channel, dataVersion, updatedAt, source, ...content } = file
  JSON.stringify(content, (_, v) => (typeof v === 'string' && texts.push(v), v))
  return [...new Set(texts.join(''))].filter((c) => c > ' ' && !charset.includes(c)).sort().join('')
}

// 無ければ null。それ以外の失敗は投げる（配信中の枠を落としたまま出さないため）。
// github.io はときどき 503 を返すので、5xx と通信の失敗は間を空けて数回やり直す
const RETRY_WAITS = [5000, 15000, 30000]
async function fetchText(url) {
  for (let attempt = 0; ; attempt++) {
    let res = null
    let failure
    try {
      res = await fetch(url, { cache: 'no-store' })
      if (res.status === 404) return null
      if (res.ok) return await res.text()
      failure = `${res.status}`
    } catch (e) {
      failure = e.message
    }
    const retryable = !res || res.status >= 500 || res.status === 429
    if (!retryable || attempt >= RETRY_WAITS.length) throw new Error(`${url} を取得できません（${failure}）`)
    console.log(`${url} を取得できません（${failure}）。${RETRY_WAITS[attempt] / 1000} 秒後にやり直します`)
    await new Promise((resolve) => setTimeout(resolve, RETRY_WAITS[attempt]))
  }
}

async function readLive(base, channel) {
  const text = await fetchText(`${base}/${channel}/index.json`)
  if (text === null) return null
  const index = JSON.parse(text)
  const files = {}
  for (const [i, version] of (index.slots ?? []).entries()) {
    if (!version) continue
    const body = await fetchText(`${base}/${channel}/data-${i}.json`)
    if (body === null) throw new Error(`配信中の ${channel}/data-${i}.json（版 ${version}）がありません`)
    files[`data-${i}.json`] = body
  }
  return { index, files }
}

async function main([source = 'https://vrcroa.net/data/modules.json', out = '_site/modules/v1', liveBase = 'https://harushironeko.github.io/RoA_InformationStore/modules/v1']) {
  const text = /^https?:/.test(source) ? await fetchText(source) : existsSync(source) ? readFileSync(source, 'utf8') : null
  // 公式サイトがまだこのファイルを出していないと、JSON でないもの（案内のページ）が返ることがある。そのときも「まだ無い」として扱う
  let doc = null
  try { doc = text === null ? null : JSON.parse(text) } catch { console.log(`${source} が JSON ではありません`) }
  if (doc && doc.schemaVersion !== SCHEMA_VERSION) throw new Error(`モジュールデータの schemaVersion が ${doc.schemaVersion} です（${SCHEMA_VERSION} だけ扱えます）`)
  if (!doc) console.log('モジュールデータがまだありません。配信中のものをそのまま残します')
  // ワールドのフォントの文字一覧（まだ無い。modules/charset.txt を置いたら、無い字をここで知らせる）
  const charsetPath = new URL('./charset.txt', import.meta.url)
  const charset = existsSync(charsetPath) ? readFileSync(charsetPath, 'utf8') : null
  let changed = false
  rmSync(out, { recursive: true, force: true })
  for (const channel of CHANNELS) {
    const built = buildChannel(doc, channel, await readLive(liveBase, channel))
    changed ||= built.changed
    mkdirSync(join(out, channel), { recursive: true })
    for (const [name, body] of Object.entries(built.files)) writeFileSync(join(out, channel, name), body)
    if (!built.file) continue
    console.log(`${channel}: 版 ${built.file.dataVersion}（${built.changed ? '新しく配信' : '配信済み'}）`)
    const missing = charset ? missingGlyphs(built.file, charset) : ''
    if (missing) console.log(`${channel}: フォントに無い字 ${missing}`)
  }
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message)
    process.exit(1)
  })
}
