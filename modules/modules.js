// VRChat ワールド（Plot_OverDose_OverRide）のモジュールデータ。形式は C:\Plot_OverDose_OverRide\ModuleData\FORMAT.md
// Firestore の modules/data の1ドキュメントに持つ:
//   { schemaVersion, prod: { dataVersion, updatedAt, source }, test: { 同じ }, drugs: [本番仕様], overrides: { 要素のキー: { 項目: 値 } } }
// テスト仕様は「本番仕様と違う値を入力した項目だけ」（overrides）で、配信と CLI の取得のときに本番仕様へ当てる。
// ブラウザ・CLI（Node）・RoA_InformationStore の modules/build.js（このファイルの写し）が使うので、Firebase や import.meta.env に触らない
export const SCHEMA_VERSION = 1
export const CHANNELS = ['prod', 'test']
export const CHANNEL_LABELS = { prod: '本番仕様', test: 'テスト仕様' }

// 編集できる項目。type: text（1行）/ long（文章）/ int / float / bool。max は入力できる上限
const f = (key, label, type, extra = {}) => ({ key, label, type, ...extra })
export const DRUG_FIELDS = [f('name', '名前', 'text'), f('intro', '説明', 'long')]
// display（オプション画面に出す文字）は数値を変えても自動では変わらないので、元の数値の隣に並べる（of: 元の数値の項目）
export const MODULE_FIELDS = [
  f('name', '名前', 'text'), f('intro', '説明', 'long'),
  f('cost', '配合コスト', 'int', { max: 12 }),
  f('coolTime', 'クールタイム（秒）', 'float'), f('display.coolTime', '表示: クールタイム', 'text', { of: 'coolTime' }),
  f('alcp', 'AlcP', 'int'), f('display.alcp', '表示: AlcP', 'text', { of: 'alcp' }),
  f('hp', 'HP', 'int'), f('display.hp', '表示: HP', 'text', { of: 'hp' }),
  f('cp', 'CP', 'int'), f('display.cp', '表示: CP', 'text', { of: 'cp' }),
  f('capacity', '装弾数', 'int'), f('maxFireCount', '最大の弾数', 'int'), f('addFireCount', '1発目に付く弾数', 'int'),
  f('quick', '2段階クールタイム', 'bool'), f('quickWindow', '撃てる残り秒数', 'float'), f('quickCostRate', 'その時の AlcP 倍率', 'int'),
  f('display.damage', '表示: 与ダメージ', 'text'), f('display.hpRate', '表示: HP 倍率', 'text'), f('display.guardRate', '表示: 対ガード倍率', 'text'),
  f('display.style', '表示: 距離', 'text'), f('display.getEffect', '表示: 取得エフェクト', 'text'), f('display.giveEffect', '表示: 与エフェクト', 'text'),
]
export const BULLET_FIELDS = [
  f('damage', '威力', 'int'), f('hpRate', 'HP 倍率', 'float'), f('guardRate', '対ガード倍率', 'float'), f('delayDamage', '遅れて出る威力', 'int'),
  f('decay', '距離で威力を変える', 'bool'), f('decayDistance', '変わる距離（m）', 'float'), f('decayDamage', '変わった後の威力', 'int'),
  f('lostDamage', '当たった後の威力', 'int'), f('lostNumber', 'その回数', 'int'),
]
export const FIELDS = { drug: DRUG_FIELDS, module: MODULE_FIELDS, bullet: BULLET_FIELDS }
const DISPLAY_KEYS = ['damage', 'alcp', 'hp', 'cp', 'hpRate', 'guardRate', 'coolTime', 'style', 'getEffect', 'giveEffect']

// 上書き・編集で要素を指すキー。弾丸の key は薬品の中でだけ重ならないので、薬品の番号を付ける
export const drugKey = (d) => `d${d.index}`
export const moduleKey = (m) => `m${m.id}`
export const bulletKey = (d, b) => `b${d.index}:${b.key}`

// 項目の読み書き（'display.coolTime' は display の中）
export const getField = (obj, key) => (key.startsWith('display.') ? obj?.display?.[key.slice(8)] : obj?.[key])
export const setField = (obj, key, value) => (key.startsWith('display.') ? { ...obj, display: { ...obj.display, [key.slice(8)]: value } } : { ...obj, [key]: value })

const isText = (def) => def.type === 'text' || def.type === 'long'
const lines = (v) => String(v).replace(/\r\n?/g, '\n')
const round4 = (n) => Math.round(n * 1e4) / 1e4
// 改行の書き方だけの違いは、違いに数えない
export const sameValue = (a, b) => (typeof a === 'string' && typeof b === 'string' ? lines(a) === lines(b) : a === b)

// 値の確認。問題があれば文、無ければ ''。
// 範囲（0 以上・max 以下）は画面の入力でだけ確かめる（range）。Unity のデータには回復の弾（威力が負）や、撃つと増えるコスト（負）があるので、
// 取り込みでは型だけを見て、画面でも本番仕様が負の項目は負のまま直せるようにする（negative）
export function checkValue(def, v, { range = false, negative = false } = {}) {
  if (isText(def)) return typeof v === 'string' ? '' : '文字を入れてください'
  if (def.type === 'bool') return typeof v === 'boolean' ? '' : 'true か false にしてください'
  if (typeof v !== 'number' || !Number.isFinite(v)) return '数値を入れてください'
  if (def.type === 'int' && !Number.isInteger(v)) return '整数を入れてください'
  if (range && v < 0 && !negative) return '0 以上にしてください'
  if (range && def.max !== undefined && v > def.max) return `${def.max} 以下にしてください`
  return ''
}
const tidy = (def, v) => (isText(def) ? lines(v) : def.type === 'float' ? round4(v) : v)

// 入力欄の値（数値の欄は文字列で来る）を項目の型に直す。{ value } か { error }。prod は今の本番仕様の値
export function parseInput(def, raw, prod) {
  const value = isText(def) || def.type === 'bool' ? raw : String(raw).trim() === '' ? NaN : Number(raw)
  const error = checkValue(def, value, { range: true, negative: typeof prod === 'number' && prod < 0 })
  return error ? { error } : { value: tidy(def, value) }
}

// 薬品 → [{ key, kind, entity, drug }]（薬品・モジュール3つ・弾丸の順）
export const entitiesOf = (drug) => [
  { key: drugKey(drug), kind: 'drug', entity: drug, drug },
  ...(drug.modules ?? []).map((m) => ({ key: moduleKey(m), kind: 'module', entity: m, drug })),
  ...(drug.bullets ?? []).map((b) => ({ key: bulletKey(drug, b), kind: 'bullet', entity: b, drug })),
]

// 上書きのうち、今の本番仕様と違う値になっているものだけ [項目, 値]
export const overrideEntries = (kind, entity, over) => FIELDS[kind]
  .map((def) => [def, getField(over, def.key)])
  .filter(([def, v]) => v !== undefined && !checkValue(def, v) && !sameValue(v, getField(entity, def.key)))
export const diffCount = (kind, entity, over) => (over ? overrideEntries(kind, entity, over).length : 0)
export const drugDiffCount = (drug, overrides) => entitiesOf(drug).reduce((n, e) => n + diffCount(e.kind, e.entity, overrides?.[e.key]), 0)

// 要素ごとに fn(要素の情報) の結果で置き換える
const mapEntities = (drugs, fn) => drugs.map((drug) => {
  const d = fn({ key: drugKey(drug), kind: 'drug', entity: drug, drug })
  return {
    ...d,
    modules: (drug.modules ?? []).map((m) => fn({ key: moduleKey(m), kind: 'module', entity: m, drug })),
    bullets: (drug.bullets ?? []).map((b) => fn({ key: bulletKey(drug, b), kind: 'bullet', entity: b, drug })),
  }
})

// 本番仕様に上書きを当てた、全部の値が入ったテスト仕様
export const applyOverrides = (drugs, overrides = {}) => mapEntities(drugs, ({ key, kind, entity }) =>
  overrideEntries(kind, entity, overrides[key]).reduce((e, [def, v]) => setField(e, def.key, v), entity))

// 残す上書きだけにする: 今ある要素の、編集できる項目で、本番仕様と違う値
export function pruneOverrides(drugs, overrides = {}) {
  const out = {}
  for (const drug of drugs) {
    for (const { key, kind, entity } of entitiesOf(drug)) {
      const kept = overrideEntries(kind, entity, overrides[key])
      if (kept.length) out[key] = kept.reduce((o, [def, v]) => setField(o, def.key, tidy(def, v)), {})
    }
  }
  return out
}

// 日本時間の ISO 8601（秒まで）
export const jstIso = (now = new Date()) => new Date(now.getTime() + 9 * 3600e3).toISOString().replace(/\.\d+Z$/, '+09:00')

const stable = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x))
const versionOf = (doc, channel) => doc?.[channel]?.dataVersion ?? 0

// 中身を置き換えて、変わった仕様の版を 1 増やす。本番仕様が変わればテスト仕様の中身も変わるので、両方増やす。
// 何も変わらなければ doc をそのまま返す（番号も増やさない）
export function commit(doc, drugs, overrides, source, now = new Date()) {
  const kept = pruneOverrides(drugs, overrides)
  const prodChanged = stable(drugs) !== stable(doc?.drugs ?? null)
  const testChanged = prodChanged || stable(kept) !== stable(doc?.overrides ?? {})
  if (!testChanged) return { doc, prodChanged, testChanged }
  const stamp = (channel) => ({ dataVersion: versionOf(doc, channel) + 1, updatedAt: jstIso(now), source })
  return {
    doc: { schemaVersion: SCHEMA_VERSION, prod: prodChanged ? stamp('prod') : doc.prod, test: stamp('test'), drugs, overrides: kept },
    prodChanged, testChanged,
  }
}

// 編集画面の入力をサーバーの最新に当てる。
// edits: { prod: { 要素のキー: { 項目: 値 } }, test: { 要素のキー: { 項目: 値 か null（テスト仕様を消す）} } }
// 無くなった要素・正しくない値は飛ばす
export function applyEdits(doc, edits, now = new Date()) {
  const usable = (kind, map) => FIELDS[kind].filter((def) => map?.[def.key] !== undefined)
  const drugs = mapEntities(doc.drugs ?? [], ({ key, kind, entity }) =>
    usable(kind, edits.prod?.[key]).reduce((e, def) => (checkValue(def, edits.prod[key][def.key]) ? e : setField(e, def.key, edits.prod[key][def.key])), entity))
  const overrides = {}
  for (const drug of drugs) {
    for (const { key, kind } of entitiesOf(drug)) {
      let over = doc.overrides?.[key] ?? {}
      for (const def of usable(kind, edits.test?.[key])) {
        const v = edits.test[key][def.key]
        if (v === null || !checkValue(def, v)) over = setField(over, def.key, v === null ? undefined : v)
      }
      overrides[key] = over
    }
  }
  return commit(doc, drugs, overrides, 'alche', now)
}

// ---- ファイルの形（FORMAT.md）。Firestore は項目の順を保たないので、ここで並べ直す ----
const pick = (kind, e) => FIELDS[kind].filter((def) => !def.key.startsWith('display.')).map((def) => [def.key, getField(e, def.key)])
const orderDrug = (d) => ({
  index: d.index, ...Object.fromEntries(pick('drug', d)), sort: d.sort, staff: d.staff, debug: d.debug, rp: d.rp,
  modules: [...(d.modules ?? [])].sort((a, b) => a.slot - b.slot).map((m) => ({
    id: m.id, slot: m.slot, ...Object.fromEntries(pick('module', m)), display: Object.fromEntries(DISPLAY_KEYS.map((k) => [k, m.display?.[k]])),
  })),
  bullets: (d.bullets ?? []).map((b) => ({ key: b.key, label: b.label, use: b.use, effect: b.effect, ...Object.fromEntries(pick('bullet', b)) })),
})

// 配信と CLI の取得で出すファイル。test は上書きを当てた全部の値
export function channelFile(doc, channel = 'prod') {
  if (!CHANNELS.includes(channel)) throw new Error('channel は prod か test です')
  const drugs = channel === 'test' ? applyOverrides(doc.drugs ?? [], doc.overrides) : doc.drugs ?? []
  const meta = doc[channel] ?? {}
  return {
    schemaVersion: SCHEMA_VERSION, channel, dataVersion: meta.dataVersion ?? 0, updatedAt: meta.updatedAt ?? '', source: meta.source ?? '',
    drugs: [...drugs].sort((a, b) => a.index - b.index).map(orderDrug),
  }
}

// Unity から来たファイル（本番仕様）を確かめて、薬品の配列にする。知らない項目は捨てる
export function drugsFromFile(raw) {
  if (raw?.schemaVersion !== SCHEMA_VERSION) throw new Error(`schemaVersion が ${raw?.schemaVersion} です（${SCHEMA_VERSION} だけ扱えます）`)
  if (raw.channel && raw.channel !== 'prod') throw new Error('書き込めるのは本番仕様（channel: prod）のファイルだけです')
  if (!Array.isArray(raw.drugs) || !raw.drugs.length) throw new Error('drugs がありません')
  const problems = []
  const need = (ok, where, message) => { if (!ok) problems.push(`${where}: ${message}`) }
  const int = (v) => Number.isInteger(v) && v >= 0
  const values = (kind, e, where) => FIELDS[kind].reduce((out, def) => {
    const v = getField(e, def.key)
    const error = checkValue(def, v)
    need(!error, `${where} の ${def.key}`, `${error}（${JSON.stringify(v)}）`)
    return error ? out : setField(out, def.key, tidy(def, v))
  }, {})
  const seen = new Set()
  const drugs = raw.drugs.map((d, i) => {
    const where = `薬品 ${d?.index ?? `(${i + 1}番目)`}`
    need(int(d?.index) && !seen.has(d.index), where, 'index が無いか、重なっています')
    seen.add(d?.index)
    need(typeof d?.sort === 'string', where, 'sort がありません')
    need(Array.isArray(d?.modules) && d.modules.length === 3, where, 'modules は3つ必要です')
    const keys = new Set()
    return {
      index: d?.index, ...values('drug', d, where), sort: d?.sort ?? '', staff: !!d?.staff, debug: !!d?.debug, rp: !!d?.rp,
      modules: (Array.isArray(d?.modules) ? d.modules : []).map((m, slot) => {
        need(m?.slot === slot && m?.id === d.index * 3 + slot, `${where} のモジュール ${slot}`, 'slot は 0〜2 の順、id は index × 3 + slot です')
        return { id: m?.id, slot: m?.slot, ...values('module', m, `モジュール ${m?.id}`) }
      }),
      bullets: (Array.isArray(d?.bullets) ? d.bullets : []).map((b) => {
        const at = `${where} の弾丸 ${b?.key}`
        need(typeof b?.key === 'string' && !keys.has(b.key), at, 'key が無いか、重なっています')
        keys.add(b?.key)
        need(Array.isArray(b?.use) && b.use.every((u) => typeof u === 'string'), at, 'use は文字列の配列です')
        return { key: b?.key, label: String(b?.label ?? ''), use: Array.isArray(b?.use) ? b.use : [], effect: Number.isInteger(b?.effect) ? b.effect : 0, ...values('bullet', b, at) }
      }),
    }
  })
  if (problems.length) throw new Error(`ファイルの中身に問題があります:\n${problems.slice(0, 20).join('\n')}${problems.length > 20 ? `\n…ほか ${problems.length - 20} 件` : ''}`)
  return drugs.sort((a, b) => a.index - b.index)
}

// Unity からの書き込み: 本番仕様を構造ごと置き換える。テスト仕様の上書きは、残っている要素の分だけ残す
export const replaceProd = (doc, raw, now = new Date()) => commit(doc, drugsFromFile(raw), doc?.overrides ?? {}, 'unity', now)

// 表示の文字（display）と元の数値の食い違い。文字の中の最初の数が、数値と違えば知らせる
export function displayMismatch(module, def) {
  if (!def.of) return ''
  const number = getField(module, def.of)
  const shown = String(getField(module, def.key) ?? '').match(/-?\d+(\.\d+)?/)
  return shown && Number(shown[0]) === number ? '' : `数値は ${number}`
}
