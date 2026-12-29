import { test } from 'node:test'
import assert from 'node:assert/strict'

let definition
globalThis.window = {
  __ModuleLoader__: {
    load(loaded) {
      definition = loaded
    },
  },
}

await import('../client.js')

const ReactStub = {
  createElement(type, props, ...children) {
    return { type, props: props || {}, children }
  },
  useEffect() {},
  useState(value) {
    return [typeof value === 'function' ? value() : value, () => {}]
  },
}

const mod = definition.factory((name) => {
  if (name === 'react') return ReactStub
  throw new Error(`unexpected client require: ${name}`)
})

function memoryStorage() {
  const map = new Map()
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null
    },
    setItem(key, value) {
      map.set(key, String(value))
    },
    removeItem(key) {
      map.delete(key)
    },
  }
}

function quoteFields(overrides = {}) {
  const fields = Array(88).fill('')
  fields[0] = '1'
  fields[1] = 'Test Corp'
  fields[2] = '600519'
  fields[3] = '1536.53'
  fields[4] = '1528.00'
  fields[30] = '20261229134531'
  fields[31] = '8.53'
  fields[32] = '0.56'
  fields[82] = 'CNY'
  for (const [index, value] of Object.entries(overrides)) fields[Number(index)] = value
  return fields
}

function quoteText(symbol, fields) {
  return `v_${symbol}="${fields.join('~')}";`
}

test('normalizes A-share, Hong Kong, and US symbols', () => {
  assert.equal(mod.normalizeSymbol('600519'), 'sh600519')
  assert.equal(mod.normalizeSymbol('000001'), 'sz000001')
  assert.equal(mod.normalizeSymbol('430047'), 'bj430047')
  assert.equal(mod.normalizeSymbol('920001'), 'bj920001')
  assert.equal(mod.normalizeSymbol('510300'), 'sh510300')
  assert.equal(mod.normalizeSymbol('159915'), 'sz159915')
  assert.equal(mod.normalizeSymbol('sh000001'), 'sh000001')
  assert.equal(mod.normalizeSymbol('00700'), 'hk00700')
  assert.equal(mod.normalizeSymbol('hk700'), 'hk00700')
  assert.equal(mod.normalizeSymbol('AAPL'), 'usAAPL')
  assert.equal(mod.normalizeSymbol('usaapl'), 'usAAPL')
  assert.equal(mod.normalizeSymbol('not a symbol!'), '')
  assert.equal(mod.normalizeSymbol(''), '')
})

test('parses Tencent quote payloads and market currencies', () => {
  const text = [
    quoteText('sh600519', quoteFields()),
    quoteText(
      'hk00700',
      quoteFields({ 1: 'Tencent', 2: '00700', 3: '349.80', 4: '351.80', 30: '2026/12/29 13:30:24', 31: '-2.00', 32: '-0.57', 75: 'HKD' }),
    ),
    quoteText(
      'usAAPL',
      quoteFields({ 1: 'Apple', 2: 'AAPL.OQ', 3: '343.76', 4: '345.67', 30: '2026-12-28 16:00:01', 31: '-1.91', 32: '-0.55', 35: 'USD' }),
    ),
  ].join('')

  const quotes = mod.parseQuoteText(text)
  assert.equal(quotes.sh600519.price, 1536.53)
  assert.equal(quotes.sh600519.changePercent, 0.56)
  assert.equal(quotes.sh600519.currency, 'CNY')
  assert.equal(quotes.sh600519.name, 'Test Corp')
  assert.equal(quotes.hk00700.currency, 'HKD')
  assert.equal(quotes.hk00700.changePercent, -0.57)
  assert.equal(quotes.usAAPL.currency, 'USD')
  assert.equal(quotes.usAAPL.time, '2026-12-28 16:00:01')
})

test('derives change values when the API omits them', () => {
  const fields = quoteFields({ 31: '', 32: '' })
  const quotes = mod.parseQuoteText(quoteText('sh600519', fields))
  assert.ok(Math.abs(quotes.sh600519.change - 8.53) < 1e-9)
  assert.ok(Math.abs(quotes.sh600519.changePercent - 0.558246) < 0.001)
})

test('formats percentages, money, quantities, and times', () => {
  assert.equal(mod.formatPercent(0), '0.00%')
  assert.equal(mod.formatPercent(1.236), '+1.24%')
  assert.equal(mod.formatPercent(-0.567), '-0.57%')
  assert.match(mod.formatSignedMoney(3653, 'CNY'), /^\+¥3,?653\.00$/u)
  assert.match(mod.formatSignedMoney(-500, 'CNY'), /^-¥500\.00$/u)
  assert.match(mod.formatMoney(1536.53, 'CNY'), /^¥1,?536\.53$/u)
  assert.equal(mod.formatQuantity(100), '100')
  assert.equal(mod.formatQuoteTime('20261229134531'), '2026-12-29 13:45:31')
  assert.equal(mod.formatQuoteTime('2026/12/29 13:30:24'), '2026-12-29 13:30:24')
})

test('computes position profit, return, and today P/L from cost and previous close', () => {
  const holding = { quantity: 100, cost: 1500 }
  const quote = { price: 1536.53, previousClose: 1528, change: 8.53 }
  assert.ok(Math.abs(mod.profitForHolding(holding, quote) - 3653) < 1e-9)
  assert.ok(Math.abs(mod.returnPercentForHolding(holding, quote) - 2.4353333) < 0.001)
  assert.ok(Math.abs(mod.todayProfitForHolding(holding, quote) - 853) < 1e-9)
  assert.ok(Math.abs(mod.todayProfitForHolding(holding, { price: 12.11, previousClose: 0, change: 0.03 }) - 3) < 1e-9)
  assert.equal(mod.profitForHolding({ quantity: 0, cost: 1500 }, quote), null)
  assert.equal(mod.profitForHolding({ quantity: 100, cost: 0 }, quote), null)
  assert.equal(mod.todayProfitForHolding({ quantity: 0 }, quote), null)
})

test('aggregates total profit and cost-weighted return across holdings', () => {
  const holdings = [
    { id: 'a', symbol: 'sh600519', quantity: 100, cost: 1500 },
    { id: 'b', symbol: 'sz000001', quantity: 200, cost: 10 },
    { id: 'c', symbol: 'sz000002', quantity: 0, cost: 10 },
  ]
  const summary = mod.summarizePortfolio(holdings, {
    sh600519: { price: 1536.53, currency: 'CNY' },
    sz000001: { price: 12.11, currency: 'CNY' },
  })
  assert.equal(summary.mixedProfit, false)
  assert.equal(summary.configuredCount, 3)
  assert.equal(summary.profitIncludedCount, 2)
  assert.equal(summary.profitBuckets.length, 1)
  assert.equal(summary.primaryProfit.currency, 'CNY')
  assert.ok(Math.abs(summary.primaryProfit.profit - 4075) < 1e-9)
  assert.ok(Math.abs(summary.primaryProfit.cost - 152000) < 1e-9)
  assert.ok(Math.abs(summary.primaryProfit.returnPercent - (4075 / 152000) * 100) < 1e-9)
})

test('aggregates today change by previous-close value without requiring cost', () => {
  const holdings = [
    { id: 'a', symbol: 'sh600519', quantity: 100, cost: 1500 },
    { id: 'b', symbol: 'sz000001', quantity: 200, cost: 10 },
    { id: 'c', symbol: 'sh600000', quantity: 300, cost: 0 },
  ]
  const summary = mod.summarizePortfolio(holdings, {
    sh600519: { price: 1536.53, previousClose: 1528, change: 8.53, currency: 'CNY' },
    sz000001: { price: 12.11, previousClose: 12.08, change: 0.03, currency: 'CNY' },
    sh600000: { price: 20, previousClose: 19.5, change: 0.5, currency: 'CNY' },
  })
  assert.equal(summary.dailyIncludedCount, 3)
  assert.equal(summary.profitIncludedCount, 2)
  assert.equal(summary.mixedDaily, false)
  assert.equal(summary.primaryDaily.currency, 'CNY')
  assert.ok(Math.abs(summary.primaryDaily.profit - 1009) < 1e-9)
  assert.ok(Math.abs(summary.primaryDaily.cost - 161066) < 1e-9)
  assert.ok(Math.abs(summary.primaryDaily.returnPercent - (1009 / 161066) * 100) < 1e-9)
})

test('keeps currencies separate in the aggregate instead of adding them unchecked', () => {
  const holdings = [
    { id: 'a', symbol: 'sh600519', quantity: 100, cost: 1500 },
    { id: 'b', symbol: 'hk00700', quantity: 100, cost: 300 },
  ]
  const summary = mod.summarizePortfolio(holdings, {
    sh600519: { price: 1536.53, currency: 'CNY' },
    hk00700: { price: 349.8, currency: 'HKD' },
  })
  assert.equal(summary.mixedProfit, true)
  assert.equal(summary.profitBuckets.length, 2)
  assert.equal(summary.primaryProfit.currency, 'CNY')
  assert.ok(Math.abs(summary.primaryProfit.profit - 3653) < 1e-9)
  assert.equal(summary.profitBuckets[1].currency, 'HKD')
  assert.ok(Math.abs(summary.profitBuckets[1].profit - 4980) < 1e-9)

  const empty = mod.summarizePortfolio(
    [{ id: 'a', symbol: 'sh600519', quantity: 0, cost: 0 }],
    { sh600519: { price: 1536.53, currency: 'CNY' } },
  )
  assert.equal(empty.primaryProfit, null)
  assert.equal(empty.primaryDaily, null)
  assert.equal(empty.profitIncludedCount, 0)
  assert.equal(empty.dailyIncludedCount, 0)
  assert.equal(empty.configuredCount, 1)
})

test('supports red-up/green-down, green-up/red-down, and no-color modes', () => {
  assert.equal(mod.toneClass(1, 'cn'), 'skt-up')
  assert.equal(mod.toneClass(-1, 'cn'), 'skt-down')
  assert.equal(mod.toneClass(1, 'us'), 'skt-down')
  assert.equal(mod.toneClass(-1, 'us'), 'skt-up')
  assert.equal(mod.toneClass(1, 'off'), 'skt-flat')
  assert.match(mod.toneColor(1, 'cn'), /error/u)
  assert.match(mod.toneColor(-1, 'cn'), /success/u)
  assert.match(mod.toneColor(1, 'us'), /success/u)
  assert.match(mod.toneColor(-1, 'us'), /error/u)
  assert.match(mod.toneColor(1, 'off'), /label-primary/u)
})

test('uses tickers for English full labels and supports abbreviations and hidden labels', () => {
  const tZh = (key) =>
    ({
      badgeTotalLabel: '总盈亏',
      badgeAccountDailyLabel: '账户今日',
    })[key]
  const tEn = (key) =>
    ({
      badgeTotalLabel: 'Total P/L',
      badgeAccountDailyLabel: 'Today P/L',
    })[key]
  const selected = { symbol: 'usAAPL' }
  const quote = { name: '苹果' }

  assert.equal(
    mod.badgeLabel({ view: 'stock-daily', labelMode: 'full' }, selected, quote, tZh, 'zh-CN'),
    '苹果',
  )
  assert.equal(
    mod.badgeLabel({ view: 'stock-daily', labelMode: 'full' }, selected, quote, tEn, 'en'),
    'AAPL',
  )
  assert.equal(
    mod.badgeLabel({ view: 'stock-daily', labelMode: 'abbr' }, selected, quote, tZh, 'zh-CN'),
    'AAPL',
  )
  assert.equal(
    mod.badgeLabel({ view: 'account-daily', labelMode: 'abbr' }, selected, quote, tEn, 'en'),
    'DAY',
  )
  assert.equal(
    mod.badgeLabel({ view: 'total-profit', labelMode: 'abbr' }, selected, quote, tEn, 'en'),
    'P/L',
  )
  assert.equal(
    mod.badgeLabel({ view: 'total-profit', labelMode: 'full' }, selected, quote, tZh, 'zh-CN'),
    '总盈亏',
  )
  assert.equal(
    mod.badgeLabel({ view: 'account-daily', labelMode: 'full' }, selected, quote, tEn, 'en'),
    'Today P/L',
  )
  assert.equal(
    mod.badgeLabel({ view: 'total-profit', labelMode: 'none' }, selected, quote, tEn, 'en'),
    '',
  )
  assert.equal(mod.holdingOptionLabel({ symbol: 'sh600519', name: '贵州茅台' }, { name: '贵州茅台' }, 'en'), '600519')
  assert.equal(mod.holdingOptionLabel({ symbol: 'sh600519', name: '贵州茅台' }, { name: '贵州茅台' }, 'zh-CN'), '贵州茅台 600519')
})

test('loads the legacy stock-ticker storage key and restores a valid selection', () => {
  const storage = memoryStorage()
  storage.setItem(
    'dsh.stock-ticker.v1',
    JSON.stringify({
      holdings: [
        { id: 'a', symbol: '600519', quantity: 100, cost: 1500 },
        { id: 'b', symbol: '000001', quantity: 200, cost: 10 },
      ],
      mode: 'percent',
      refreshSec: 10,
    }),
  )
  const store = mod.createStockStore({ storage, fetchImpl: async () => new Response('', { status: 200 }) })
  const state = store.getState()
  assert.equal(state.view, 'stock-daily')
  assert.equal(state.colorMode, 'cn')
  assert.equal(state.labelMode, 'full')
  assert.equal(state.selectedId, 'a')
  assert.equal(mod.findSelectedHolding(state.holdings, 'missing').id, 'a')
  assert.equal(mod.findSelectedHolding(state.holdings, 'b').id, 'b')
})

test('store fetches quotes, persists settings, and toggles mode', async () => {
  const storage = memoryStorage()
  const urls = []
  const fetchImpl = async (url) => {
    urls.push(url)
    const body = [
      quoteText('sh600519', quoteFields()),
      quoteText('sz000001', quoteFields({ 1: 'Ping An', 2: '000001', 3: '12.11', 4: '12.08', 31: '0.03', 32: '0.25' })),
    ].join('')
    return new Response(body, { status: 200 })
  }

  const store = mod.createStockStore({ storage, fetchImpl, now: () => 1700000000000 })
  store.setHoldings([
    { id: 'a', symbol: '600519', quantity: 100, cost: 1500 },
    { id: 'b', symbol: '000001', quantity: 200, cost: 10 },
  ])
  await store.refresh()

  let state = store.getState()
  assert.equal(state.status, 'ok')
  assert.equal(state.holdings.length, 2)
  assert.equal(state.quotes.sh600519.price, 1536.53)
  assert.equal(state.quotes.sz000001.price, 12.11)
  assert.equal(state.holdings[0].name, 'Test Corp')
  assert.equal(state.holdings[1].name, 'Ping An')
  assert.equal(state.lastUpdated, 1700000000000)
  assert.match(urls[0], /sh600519,sz000001/u)

  assert.equal(state.view, 'stock-daily')
  assert.equal(store.setMode('profit'), true)
  assert.equal(store.toggleMode(), 'percent')
  assert.equal(store.toggleMode(), 'profit')
  assert.equal(store.setView('account-daily'), true)
  assert.equal(store.setView('bogus'), false)
  assert.equal(store.setView('total-profit'), true)
  assert.equal(store.setSelected('b'), true)
  assert.equal(store.setSelected('missing'), false)
  assert.equal(store.setColorMode('us'), true)
  assert.equal(store.setColorMode('bogus'), false)
  assert.equal(store.setLabelMode('abbr'), true)
  assert.equal(store.setLabelMode('bogus'), false)
  store.setRefreshSec(30)

  const persisted = JSON.parse(storage.getItem('dsh.stock-bar.v1'))
  assert.equal(persisted.mode, 'profit')
  assert.equal(persisted.view, 'total-profit')
  assert.equal(persisted.colorMode, 'us')
  assert.equal(persisted.labelMode, 'abbr')
  assert.equal(persisted.selectedId, 'b')
  assert.equal(persisted.refreshSec, 30)
  assert.equal(persisted.holdings[0].symbol, 'sh600519')

  assert.equal(store.setHoldings([{ id: 'b', symbol: '000001', quantity: 0, cost: 0 }]), true)
  await store.refresh()
  state = store.getState()
  assert.equal(state.holdings.length, 1)
  assert.equal(state.selectedId, 'b')
  assert.deepEqual(Object.keys(state.quotes), ['sz000001'])
  assert.equal(state.lastUpdated, 1700000000000)
})

test('store keeps previous quotes when a refresh fails', async () => {
  const storage = memoryStorage()
  let fail = false
  const fetchImpl = async () => {
    if (fail) return new Response('upstream error', { status: 503 })
    return new Response(quoteText('sh600519', quoteFields()), { status: 200 })
  }
  const store = mod.createStockStore({ storage, fetchImpl })
  store.setHoldings([{ id: 'a', symbol: '600519', quantity: 100, cost: 1500 }])
  await store.refresh()
  fail = true
  await store.refresh()
  const state = store.getState()
  assert.equal(state.status, 'error')
  assert.equal(state.error.code, 'http')
  assert.equal(state.error.status, 503)
  assert.equal(state.quotes.sh600519.price, 1536.53)
})

test('store reports unknown symbols and clears quotes when all are missing', async () => {
  const storage = memoryStorage()
  const fetchImpl = async () => new Response('v_pv_none_match="1";', { status: 200 })
  const store = mod.createStockStore({ storage, fetchImpl })
  store.setHoldings([{ id: 'a', symbol: '600519', quantity: 100, cost: 1500 }])
  await store.refresh()
  const state = store.getState()
  assert.equal(state.status, 'error')
  assert.equal(state.error.code, 'not-found')
  assert.deepEqual(state.missing, ['sh600519'])
  assert.deepEqual(state.quotes, {})
})

test('validates draft rows and rejects duplicate or malformed holdings', () => {
  const result = mod.validateDraft([
    { id: 'a', symbol: '600519', name: '', quantity: '100', cost: '1500' },
    { id: 'b', symbol: '600519', name: '', quantity: '1', cost: '1' },
    { id: 'c', symbol: 'oops!', name: '', quantity: '', cost: '' },
    { id: 'd', symbol: '000001', name: '', quantity: '-5', cost: '10' },
    { id: 'e', symbol: '', name: '', quantity: '', cost: '' },
  ])
  assert.equal(result.rows.length, 1)
  assert.equal(result.rows[0].symbol, 'sh600519')
  assert.equal(result.rows[0].quantity, 100)
  assert.equal(result.rowErrors.a, undefined)
  assert.equal(result.rowErrors.b, 'errCodeDuplicate')
  assert.equal(result.rowErrors.c, 'errCodeInvalid')
  assert.equal(result.rowErrors.d, 'errQuantity')
  assert.equal(result.rowErrors.e, 'errCodeRequired')
})

test('registers composer dock, settings section, and both locales', () => {
  const registrations = []
  const locales = []
  let activeLocale = 'zh-CN'
  const ctx = {
    effect(fn) {
      return fn()
    },
    locale: {
      getLocale() {
        return { active: activeLocale }
      },
      register(namespace, dictionaries) {
        locales.push({ namespace, dictionaries })
        return () => {}
      },
    },
    slots: {
      inject(_name, factory) {
        return factory()
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
  }

  mod.apply(ctx)
  assert.deepEqual(
    registrations.map((entry) => entry.options.name),
    ['conversation.composer.dock', 'settings.section'],
  )
  assert.equal(registrations[0].component, mod.StockBadge)
  assert.equal(registrations[1].component, mod.StockSettings)
  assert.equal(locales.length, 1)
  assert.equal(locales[0].namespace, 'stock-bar')
  assert.ok(locales[0].dictionaries.zh.brand)
  assert.ok(locales[0].dictionaries.en.brand)
  assert.equal(registrations[1].options.label(), '股票行情')
  activeLocale = 'en-US'
  assert.equal(registrations[1].options.label(), 'Stock Bar')
})

test('all referenced locale keys exist in Chinese and English', async () => {
  const source = await import('node:fs/promises').then((fs) =>
    fs.readFile(new URL('../client.js', import.meta.url), 'utf8'),
  )
  const used = new Set([...source.matchAll(/\bt\('([^']+)'/gu)].map((match) => match[1]))
  for (const [name, dictionary] of [
    ['zh', mod.LOCALE_ZH],
    ['en', mod.LOCALE_EN],
  ]) {
    for (const key of used) {
      assert.ok(key in dictionary, `${name} locale is missing ${key}`)
    }
  }
})
