window.__ModuleLoader__.load({
  id: '@geraltlolo/dsh-stockbar',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React

    const NS = 'stock-bar'
    const PLUGIN_VERSION = '0.1.0'
    const STORAGE_KEY = 'dsh.stock-bar.v1'
    const LEGACY_STORAGE_KEYS = ['dsh.stock-ticker.v1']
    const QUOTE_ENDPOINT = 'https://qt.gtimg.cn/q='
    const QUOTE_TIMEOUT_MS = 12_000
    const REFRESH_OPTIONS = [5, 10, 15, 30, 60]
    const DEFAULT_REFRESH_SEC = 10
    const MAX_HOLDINGS = 20
    const MODES = ['percent', 'profit']
    const VIEWS = ['stock-daily', 'account-daily', 'total-profit']
    const COLOR_MODES = ['cn', 'us', 'off']
    const LABEL_MODES = ['full', 'abbr', 'none']

    const UP_COLOR = 'var(--dsw-alias-state-error-primary, #d92d20)'
    const DOWN_COLOR = 'var(--dsw-alias-state-success-primary, #067647)'
    const FLAT_COLOR = 'var(--dsw-alias-label-secondary, #6b7280)'
    const NEUTRAL_COLOR = 'var(--dsw-alias-label-primary, #111827)'

    let localeService = null

    const SETTINGS_CSS = `
.skt-root { display: flex; flex-direction: column; gap: 14px; max-width: 920px; color: var(--dsw-alias-label-primary); }
.skt-header { display: flex; flex-direction: column; gap: 6px; }
.skt-title { margin: 0; font-size: 18px; line-height: 26px; font-weight: 600; letter-spacing: 0.02em; }
.skt-intro { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.skt-card { box-sizing: border-box; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg, 12px); background: var(--dsw-alias-bg-base); padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.skt-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.skt-section-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.skt-hint { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.skt-input { box-sizing: border-box; width: 100%; min-width: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 6px); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; padding: 6px 9px; outline: none; }
.skt-input:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; border-color: transparent; }
.skt-input::placeholder { color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary)); }
.skt-input:disabled { opacity: 0.55; }
.skt-input[aria-invalid="true"] { border-color: var(--dsw-alias-state-error-primary, #d92d20); }
.skt-table { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.skt-row-head, .skt-row { display: grid; grid-template-columns: minmax(112px, 1.35fr) 70px 82px minmax(138px, 1.5fr) 28px; gap: 8px; align-items: center; }
.skt-row-head { padding: 0 3px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.skt-item { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.skt-row { border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-bg-base); padding: 8px; }
.skt-code { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.skt-name { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.skt-quote { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-variant-numeric: tabular-nums; }
.skt-quote-main { color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.skt-quote-sub { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.skt-profit { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-variant-numeric: tabular-nums; }
.skt-profit-main { font-size: 13px; line-height: 18px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.skt-profit-sub { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.skt-up { color: var(--dsw-alias-state-error-primary, #d92d20); }
.skt-down { color: var(--dsw-alias-state-success-primary, #067647); }
.skt-flat, .skt-muted { color: var(--dsw-alias-label-secondary); }
.skt-muted { font-size: 12px; line-height: 18px; }
.skt-remove { appearance: none; width: 28px; height: 28px; padding: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-tertiary); font: inherit; font-size: 16px; line-height: 24px; cursor: pointer; }
.skt-remove:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.skt-remove:focus-visible, .skt-btn:focus-visible, .skt-seg-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.skt-row-error { padding: 0 3px; color: var(--dsw-alias-state-error-primary, #d92d20); font-size: 12px; line-height: 18px; }
.skt-btn { appearance: none; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; padding: 5px 12px; cursor: pointer; white-space: nowrap; }
.skt-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.skt-btn:disabled { opacity: 0.45; cursor: default; }
.skt-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.skt-status { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.skt-status.ok { color: var(--dsw-alias-state-success-primary, #067647); }
.skt-status.error { color: var(--dsw-alias-state-error-primary, #d92d20); }
.skt-notice { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.skt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; align-items: end; }
.skt-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.skt-segment { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-interactive-bg-hover); align-self: flex-start; }
.skt-seg-btn { appearance: none; border: none; border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; padding: 4px 10px; cursor: pointer; }
.skt-seg-btn[aria-pressed="true"] { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); box-shadow: var(--dsw-elevation-soft); }
.skt-empty { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; padding: 8px 2px 2px; }
@media (max-width: 760px) {
  .skt-row-head { display: none; }
  .skt-row { grid-template-columns: 1fr 1fr; }
  .skt-code { grid-column: 1 / -1; }
  .skt-quote, .skt-profit { grid-column: span 2; }
  .skt-remove { position: absolute; right: 8px; top: 8px; }
  .skt-item { position: relative; }
}
`

    // ---------------------------------------------------------------------
    // Pure helpers: symbols, quotes, formatting, and position math
    // ---------------------------------------------------------------------

    /** Normalize user input to the symbol form expected by Tencent's quote API. */
    function normalizeSymbol(value) {
      if (typeof value !== 'string') return ''
      const raw = value.trim().replace(/\s+/gu, '')
      if (!raw) return ''

      let match = /^(sh|sz|bj)(\d{6})$/iu.exec(raw)
      if (match) return `${match[1].toLowerCase()}${match[2]}`
      match = /^hk(\d{1,5})$/iu.exec(raw)
      if (match) return `hk${match[1].padStart(5, '0')}`
      if (/^us[a-z][a-z0-9.-]{0,9}$/iu.test(raw)) return `us${raw.slice(2).toUpperCase()}`

      if (/^\d{6}$/u.test(raw)) {
        if (/^900/u.test(raw)) return `sh${raw}`
        if (/^[56]/u.test(raw)) return `sh${raw}`
        if (/^[0123]/u.test(raw)) return `sz${raw}`
        if (/^[489]/u.test(raw)) return `bj${raw}`
        return ''
      }
      if (/^\d{1,5}$/u.test(raw)) return `hk${raw.padStart(5, '0')}`
      if (/^[a-z][a-z0-9.-]{0,9}$/iu.test(raw)) return `us${raw.toUpperCase()}`
      return ''
    }

    /** Strip the API-only exchange prefix for display. */
    function symbolCode(symbol) {
      const text = typeof symbol === 'string' ? symbol : ''
      if (/^(sh|sz|bj|hk|us)/u.test(text)) return text.slice(2)
      return text
    }

    function cleanText(value, maxLength = 40) {
      if (typeof value !== 'string') return ''
      return Array.from(value.replace(/[\u0000-\u001f\u007f]/gu, '').trim())
        .slice(0, maxLength)
        .join('')
    }

    function toNonNegative(value) {
      const numeric = Number(value)
      return Number.isFinite(numeric) && numeric >= 0 ? numeric : 0
    }

    function parseOptionalNonNegative(value) {
      const text = String(value ?? '').trim()
      if (!text) return { ok: true, value: 0 }
      const numeric = Number(text)
      return Number.isFinite(numeric) && numeric >= 0
        ? { ok: true, value: numeric }
        : { ok: false, value: 0 }
    }

    function parseNumber(value) {
      if (typeof value === 'number') return Number.isFinite(value) ? value : null
      if (typeof value !== 'string') return null
      const text = value.replace(/,/gu, '').trim()
      if (!text || text === '-') return null
      const numeric = Number(text)
      return Number.isFinite(numeric) ? numeric : null
    }

    function newHoldingId() {
      holdingSequence += 1
      return `h${Date.now().toString(36)}${holdingSequence.toString(36)}${Math.random().toString(36).slice(2, 6)}`
    }

    let holdingSequence = 0

    function sanitizeHoldings(list) {
      if (!Array.isArray(list)) return []
      const holdings = []
      const seenSymbols = new Set()
      const seenIds = new Set()

      for (const item of list) {
        if (!item || typeof item !== 'object') continue
        if (holdings.length >= MAX_HOLDINGS) break
        const symbol = normalizeSymbol(typeof item.symbol === 'string' ? item.symbol : item.code)
        if (!symbol || seenSymbols.has(symbol)) continue
        let id = cleanText(typeof item.id === 'string' ? item.id : '', 64)
        if (!id || seenIds.has(id)) id = newHoldingId()
        while (seenIds.has(id)) id = newHoldingId()
        seenIds.add(id)
        seenSymbols.add(symbol)
        holdings.push({
          id,
          symbol,
          name: cleanText(typeof item.name === 'string' ? item.name : ''),
          quantity: toNonNegative(item.quantity),
          cost: toNonNegative(item.cost),
        })
      }
      return holdings
    }

    function defaultState() {
      return {
        holdings: [],
        mode: 'percent',
        view: 'stock-daily',
        colorMode: 'cn',
        labelMode: 'full',
        selectedId: '',
        refreshSec: DEFAULT_REFRESH_SEC,
        quotes: {},
        missing: [],
        status: 'idle',
        error: null,
        loading: false,
        lastUpdated: null,
      }
    }

    function normalizeRefreshSec(value) {
      const numeric = Number(value)
      return REFRESH_OPTIONS.includes(numeric) ? numeric : DEFAULT_REFRESH_SEC
    }

    function loadStoredState(storage) {
      const base = defaultState()
      if (!storage) return base
      try {
        let raw = storage.getItem(STORAGE_KEY)
        if (!raw) {
          for (const legacyKey of LEGACY_STORAGE_KEYS) {
            raw = storage.getItem(legacyKey)
            if (raw) break
          }
        }
        if (!raw) return base
        const parsed = JSON.parse(raw)
        if (parsed === null || typeof parsed !== 'object') return base
        const holdings = sanitizeHoldings(parsed.holdings)
        const selectedId = holdings.some((holding) => holding.id === parsed.selectedId)
          ? parsed.selectedId
          : holdings[0]?.id ?? ''
        return {
          ...base,
          holdings,
          mode: MODES.includes(parsed.mode) ? parsed.mode : 'percent',
          view: VIEWS.includes(parsed.view) ? parsed.view : 'stock-daily',
          colorMode: COLOR_MODES.includes(parsed.colorMode) ? parsed.colorMode : 'cn',
          labelMode: LABEL_MODES.includes(parsed.labelMode) ? parsed.labelMode : 'full',
          selectedId,
          refreshSec: normalizeRefreshSec(parsed.refreshSec),
        }
      } catch {
        return base
      }
    }

    function readBrowserStorage() {
      try {
        return globalThis.localStorage ?? null
      } catch {
        return null
      }
    }

    function canonicalQuoteKey(key) {
      const lower = key.toLowerCase()
      if (/^(sh|sz|bj|hk)\d+$/u.test(lower)) return lower
      if (/^us[a-z0-9.-]+$/u.test(lower)) return `us${key.slice(2).toUpperCase()}`
      return lower
    }

    function quoteCurrency(fields, symbol) {
      const preferred = symbol.startsWith('hk') ? 75 : symbol.startsWith('us') ? 35 : 82
      const candidate = fields[preferred]
      if (typeof candidate === 'string' && /^[A-Z]{3,4}$/u.test(candidate.trim())) {
        return candidate.trim()
      }
      if (symbol.startsWith('hk')) return 'HKD'
      if (symbol.startsWith('us')) return 'USD'
      return 'CNY'
    }

    function parseQuoteText(text) {
      const quotes = {}
      if (typeof text !== 'string') return quotes
      const pattern = /v_([A-Za-z0-9_.-]+)="([^"]*)"/gu
      let match
      while ((match = pattern.exec(text)) !== null) {
        const fields = match[2].split('~')
        if (fields.length < 33) continue
        const symbol = canonicalQuoteKey(match[1])
        const price = parseNumber(fields[3])
        const previousClose = parseNumber(fields[4]) ?? 0
        if (price === null || price <= 0) continue

        let change = parseNumber(fields[31])
        if (change === null) change = previousClose > 0 ? price - previousClose : 0
        let changePercent = parseNumber(fields[32])
        if (changePercent === null) {
          changePercent = previousClose > 0 ? ((price - previousClose) / previousClose) * 100 : 0
        }

        quotes[symbol] = {
          symbol,
          name: cleanText(fields[1] || '') || symbolCode(symbol),
          code: cleanText(fields[2] || '') || symbolCode(symbol),
          price,
          previousClose,
          change,
          changePercent,
          currency: quoteCurrency(fields, symbol),
          time: cleanText(fields[30] || '', 24),
        }
      }
      return quotes
    }

    function decodeQuoteBuffer(buffer) {
      try {
        return new TextDecoder('gbk').decode(buffer)
      } catch {
        return new TextDecoder('utf-8').decode(buffer)
      }
    }

    function currencySymbol(currency) {
      if (currency === 'CNY') return '¥'
      if (currency === 'HKD') return 'HK$'
      if (currency === 'USD') return '$'
      return currency ? `${currency} ` : ''
    }

    function numberFormat(minimumFractionDigits, maximumFractionDigits = minimumFractionDigits) {
      try {
        return new Intl.NumberFormat(undefined, { minimumFractionDigits, maximumFractionDigits })
      } catch {
        return {
          format(value) {
            return Number(value).toFixed(maximumFractionDigits)
          },
        }
      }
    }

    function formatMoney(value, currency) {
      const numeric = Number(value)
      if (!Number.isFinite(numeric)) return '—'
      const magnitude = Math.abs(numeric)
      return `${currencySymbol(currency)}${numberFormat(2).format(magnitude)}`
    }

    function formatSignedMoney(value, currency) {
      const numeric = Number(value)
      if (!Number.isFinite(numeric)) return '—'
      const rounded = Math.round(numeric * 100) / 100
      const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : ''
      return `${sign}${currencySymbol(currency)}${numberFormat(2).format(Math.abs(rounded))}`
    }

    function formatPercent(value) {
      const numeric = Number(value)
      if (!Number.isFinite(numeric)) return '—'
      const rounded = Math.round(numeric * 100) / 100
      const sign = rounded > 0 ? '+' : ''
      return `${sign}${rounded.toFixed(2)}%`
    }

    function formatQuantity(value) {
      const numeric = Number(value)
      if (!Number.isFinite(numeric)) return '—'
      const isInteger = Math.abs(numeric - Math.round(numeric)) < 1e-9
      return isInteger ? numberFormat(0).format(numeric) : numberFormat(0, 4).format(numeric)
    }

    function formatQuoteTime(raw) {
      if (typeof raw !== 'string') return ''
      const text = raw.trim()
      if (/^\d{14}$/u.test(text)) {
        return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)} ${text.slice(8, 10)}:${text.slice(10, 12)}:${text.slice(12, 14)}`
      }
      return text.replace(/\//gu, '-')
    }

    function formatClock(timestamp) {
      const value = Number(timestamp)
      if (!Number.isFinite(value)) return ''
      try {
        return new Date(value).toLocaleTimeString(undefined, {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      } catch {
        return ''
      }
    }

    function currentLocaleId() {
      try {
        const active =
          localeService && typeof localeService.getLocale === 'function'
            ? localeService.getLocale().active
            : ''
        return typeof active === 'string' ? active : ''
      } catch {
        return ''
      }
    }

    function isChineseLocale(localeId = currentLocaleId()) {
      return String(localeId).toLowerCase().startsWith('zh')
    }

    function holdingOptionLabel(holding, quote, localeId = currentLocaleId()) {
      const code = symbolCode(holding.symbol)
      if (!isChineseLocale(localeId)) return code
      const name = (quote && quote.name) || holding.name || code
      return name === code ? code : `${name} ${code}`
    }

    function toneClass(value, colorMode = 'cn') {
      const numeric = Number(value)
      if (colorMode === 'off') return 'skt-flat'
      if (!Number.isFinite(numeric) || Math.abs(numeric) < 0.005) return 'skt-flat'
      const positiveClass = colorMode === 'us' ? 'skt-down' : 'skt-up'
      const negativeClass = colorMode === 'us' ? 'skt-up' : 'skt-down'
      return numeric > 0 ? positiveClass : negativeClass
    }

    function toneColor(value, colorMode = 'cn') {
      if (colorMode === 'off') return NEUTRAL_COLOR
      const numeric = Number(value)
      if (!Number.isFinite(numeric) || Math.abs(numeric) < 0.005) return FLAT_COLOR
      if (colorMode === 'us') return numeric > 0 ? DOWN_COLOR : UP_COLOR
      return numeric > 0 ? UP_COLOR : DOWN_COLOR
    }

    function profitForHolding(holding, quote) {
      if (!holding || !quote) return null
      const quantity = Number(holding.quantity)
      const cost = Number(holding.cost)
      if (!(quantity > 0) || !(cost > 0)) return null
      return (quote.price - cost) * quantity
    }

    function returnPercentForHolding(holding, quote) {
      if (!holding || !quote) return null
      const cost = Number(holding.cost)
      if (!(cost > 0)) return null
      return ((quote.price - cost) / cost) * 100
    }

    function findSelectedHolding(holdings, selectedId) {
      if (!Array.isArray(holdings) || holdings.length === 0) return null
      return holdings.find((holding) => holding.id === selectedId) ?? holdings[0]
    }

    /** Position P/L for today, based on the previous close rather than cost. */
    function todayProfitForHolding(holding, quote) {
      if (!holding || !quote) return null
      const quantity = Number(holding.quantity)
      if (!(quantity > 0)) return null
      const price = Number(quote.price)
      const previousClose = Number(quote.previousClose)
      const change =
        previousClose > 0
          ? price - previousClose
          : Number.isFinite(Number(quote.change))
            ? Number(quote.change)
            : null
      if (!Number.isFinite(change)) return null
      return change * quantity
    }

    function finalizeBuckets(map) {
      return [...map.values()]
        .map((bucket) => ({
          ...bucket,
          returnPercent: bucket.cost > 0 ? (bucket.profit / bucket.cost) * 100 : 0,
        }))
        .sort((left, right) => right.cost - left.cost)
    }

    /**
     * Summarize both cost-basis P/L and today's change by quote currency.
     * Different currencies are kept separate rather than being added without
     * conversion. Today's change needs quantity; cost-basis P/L also needs cost.
     */
    function summarizePortfolio(holdings, quotes) {
      const profitBuckets = new Map()
      const dailyBuckets = new Map()
      let configuredCount = 0
      let includedCount = 0
      let dailyIncludedCount = 0
      const list = Array.isArray(holdings) ? holdings : []

      for (const holding of list) {
        if (!holding) continue
        configuredCount += 1
        const quote = quotes ? quotes[holding.symbol] : undefined
        const quantity = Number(holding.quantity)
        if (!quote || !(Number(quote.price) > 0) || !(quantity > 0)) continue

        const currency =
          typeof quote.currency === 'string' && quote.currency ? quote.currency : 'CNY'

        let dailyChange = null
        const previousClose = Number(quote.previousClose)
        if (previousClose > 0) {
          dailyChange = Number(quote.price) - previousClose
        } else if (Number.isFinite(Number(quote.change))) {
          dailyChange = Number(quote.change)
        }
        if (dailyChange !== null) {
          let dailyBucket = dailyBuckets.get(currency)
          if (!dailyBucket) {
            dailyBucket = { currency, profit: 0, cost: 0, marketValue: 0, count: 0 }
            dailyBuckets.set(currency, dailyBucket)
          }
          dailyBucket.profit += dailyChange * quantity
          dailyBucket.cost += (Number(quote.price) - dailyChange) * quantity
          dailyBucket.marketValue += Number(quote.price) * quantity
          dailyBucket.count += 1
          dailyIncludedCount += 1
        }

        const cost = Number(holding.cost)
        if (!(cost > 0)) continue
        let profitBucket = profitBuckets.get(currency)
        if (!profitBucket) {
          profitBucket = { currency, profit: 0, cost: 0, marketValue: 0, count: 0 }
          profitBuckets.set(currency, profitBucket)
        }
        profitBucket.profit += (Number(quote.price) - cost) * quantity
        profitBucket.cost += cost * quantity
        profitBucket.marketValue += Number(quote.price) * quantity
        profitBucket.count += 1
        includedCount += 1
      }

      const profitEntries = finalizeBuckets(profitBuckets)
      const dailyEntries = finalizeBuckets(dailyBuckets)

      return {
        profitBuckets: profitEntries,
        primaryProfit: profitEntries[0] ?? null,
        mixedProfit: profitEntries.length > 1,
        profitIncludedCount: includedCount,
        dailyBuckets: dailyEntries,
        primaryDaily: dailyEntries[0] ?? null,
        mixedDaily: dailyEntries.length > 1,
        dailyIncludedCount,
        configuredCount,
      }
    }

    function errorText(error, t) {
      if (!error) return t('errorGeneric')
      switch (error.code) {
        case 'network':
          return t('errorNetwork')
        case 'timeout':
          return t('errorTimeout')
        case 'http':
          return t('errorHttp', { status: error.status ?? '?' })
        case 'not-found':
          return t('errorNotFound')
        case 'parse':
          return t('errorParse')
        default:
          return error.message ? String(error.message) : t('errorGeneric')
      }
    }

    // ---------------------------------------------------------------------
    // Shared client store (configuration + polling)
    // ---------------------------------------------------------------------

    function createStockStore(options = {}) {
      const {
        storage = readBrowserStorage(),
        fetchImpl = typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined,
        now = Date.now,
      } = options

      let state = loadStoredState(storage)
      const listeners = new Set()
      let refreshSeq = 0
      let pollRefs = 0
      let pollTimer = null
      let visibilityListener = null
      let onlineListener = null

      function persist() {
        if (!storage) return
        try {
          storage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              holdings: state.holdings,
              mode: state.mode,
              view: state.view,
              colorMode: state.colorMode,
              labelMode: state.labelMode,
              selectedId: state.selectedId,
              refreshSec: state.refreshSec,
            }),
          )
        } catch {
          // Storage can be unavailable in private contexts; in-memory state still works.
        }
      }

      function commit(patch, { persistChange = true } = {}) {
        state = { ...state, ...patch }
        if (persistChange) persist()
        for (const listener of [...listeners]) listener()
      }

      function isDocumentHidden() {
        return typeof document !== 'undefined' && document.visibilityState === 'hidden'
      }

      async function requestQuotes(symbols) {
        if (typeof fetchImpl !== 'function') {
          const error = new Error('fetch unavailable')
          error.code = 'network'
          throw error
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null
        const timer = controller ? setTimeout(() => controller.abort(), QUOTE_TIMEOUT_MS) : null
        try {
          const url = `${QUOTE_ENDPOINT}${symbols.map((symbol) => encodeURIComponent(symbol)).join(',')}`
          let response
          try {
            response = await fetchImpl(url, {
              cache: 'no-store',
              ...(controller ? { signal: controller.signal } : {}),
            })
          } catch (error) {
            const wrapped = new Error(error && error.message ? String(error.message) : 'network error')
            wrapped.code = error && error.name === 'AbortError' ? 'timeout' : 'network'
            throw wrapped
          }
          if (!response || typeof response.arrayBuffer !== 'function') {
            const error = new Error('invalid response')
            error.code = 'parse'
            throw error
          }
          if (!response.ok) {
            const error = new Error(`HTTP ${response.status}`)
            error.code = 'http'
            error.status = response.status
            throw error
          }
          const buffer = await response.arrayBuffer()
          try {
            return parseQuoteText(decodeQuoteBuffer(buffer))
          } catch {
            const error = new Error('invalid quote payload')
            error.code = 'parse'
            throw error
          }
        } finally {
          if (timer !== null) clearTimeout(timer)
        }
      }

      async function refresh() {
        const symbols = state.holdings.map((holding) => holding.symbol)
        const seq = ++refreshSeq

        if (symbols.length === 0) {
          commit(
            {
              quotes: {},
              missing: [],
              status: 'idle',
              error: null,
              loading: false,
              lastUpdated: null,
            },
            { persistChange: false },
          )
          return null
        }

        commit({ loading: true, status: 'loading', error: null }, { persistChange: false })

        try {
          const fetched = await requestQuotes(symbols)
          if (seq !== refreshSeq) return null

          const currentSymbols = state.holdings.map((holding) => holding.symbol)
          if (
            currentSymbols.length !== symbols.length ||
            currentSymbols.some((symbol, index) => symbol !== symbols[index])
          ) {
            return null
          }

          const quotes = {}
          const missing = []
          for (const symbol of currentSymbols) {
            if (fetched[symbol]) {
              quotes[symbol] = fetched[symbol]
            } else {
              missing.push(symbol)
              if (state.quotes[symbol]) quotes[symbol] = state.quotes[symbol]
            }
          }

          if (missing.length === currentSymbols.length) {
            commit(
              {
                quotes,
                missing,
                loading: false,
                status: 'error',
                error: { code: 'not-found' },
              },
              { persistChange: false },
            )
            return null
          }

          let namesChanged = false
          const holdingsWithNames = state.holdings.map((holding) => {
            const quote = quotes[holding.symbol]
            if (!holding.name && quote && quote.name) {
              namesChanged = true
              return { ...holding, name: quote.name }
            }
            return holding
          })

          commit(
            {
              ...(namesChanged ? { holdings: holdingsWithNames } : {}),
              quotes,
              missing,
              loading: false,
              status: 'ok',
              error: null,
              lastUpdated: now(),
            },
            { persistChange: namesChanged },
          )
          return quotes
        } catch (error) {
          if (seq !== refreshSeq) return null
          commit(
            {
              loading: false,
              status: 'error',
              error: {
                code: error && error.code ? String(error.code) : 'network',
                status: error && error.status,
                message: error && error.message ? String(error.message) : undefined,
              },
            },
            { persistChange: false },
          )
          return null
        }
      }

      function clearPollTimer() {
        if (pollTimer !== null) {
          clearInterval(pollTimer)
          pollTimer = null
        }
      }

      function startPollTimer() {
        clearPollTimer()
        if (pollRefs <= 0 || isDocumentHidden() || state.holdings.length === 0) return
        pollTimer = setInterval(() => {
          if (!isDocumentHidden()) void refresh()
        }, state.refreshSec * 1000)
      }

      function startPolling() {
        pollRefs += 1
        if (pollRefs === 1) {
          if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            visibilityListener = () => {
              if (isDocumentHidden()) {
                clearPollTimer()
              } else {
                void refresh()
                startPollTimer()
              }
            }
            document.addEventListener('visibilitychange', visibilityListener)
          }
          if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            onlineListener = () => {
              void refresh()
            }
            window.addEventListener('online', onlineListener)
          }
        }
        if (!isDocumentHidden()) void refresh()
        startPollTimer()
      }

      function stopPolling() {
        pollRefs = Math.max(0, pollRefs - 1)
        if (pollRefs === 0) {
          clearPollTimer()
          if (
            visibilityListener &&
            typeof document !== 'undefined' &&
            typeof document.removeEventListener === 'function'
          ) {
            document.removeEventListener('visibilitychange', visibilityListener)
          }
          if (
            onlineListener &&
            typeof window !== 'undefined' &&
            typeof window.removeEventListener === 'function'
          ) {
            window.removeEventListener('online', onlineListener)
          }
          visibilityListener = null
          onlineListener = null
        }
      }

      function setHoldings(input) {
        const previousBySymbol = new Map(state.holdings.map((holding) => [holding.symbol, holding]))
        const next = sanitizeHoldings(input).map((holding) => {
          const previous = previousBySymbol.get(holding.symbol)
          return {
            ...holding,
            name:
              holding.name ||
              (previous && previous.name) ||
              (state.quotes[holding.symbol] && state.quotes[holding.symbol].name) ||
              '',
          }
        })
        const allowed = new Set(next.map((holding) => holding.symbol))
        const quotes = {}
        for (const [symbol, quote] of Object.entries(state.quotes)) {
          if (allowed.has(symbol)) quotes[symbol] = quote
        }
        const missing = state.missing.filter((symbol) => allowed.has(symbol))
        const selectedId = next.some((holding) => holding.id === state.selectedId)
          ? state.selectedId
          : next[0]?.id ?? ''

        commit({
          holdings: next,
          quotes,
          missing,
          selectedId,
          status: 'idle',
          error: null,
          loading: next.length > 0 && state.loading,
          lastUpdated: next.length > 0 ? state.lastUpdated : null,
        })

        if (next.length > 0) {
          void refresh()
        } else {
          refreshSeq += 1
        }
        return true
      }

      function setMode(mode) {
        if (!MODES.includes(mode)) return false
        commit({ mode })
        return true
      }

      function toggleMode() {
        commit({ mode: state.mode === 'profit' ? 'percent' : 'profit' })
        return state.mode
      }

      function setView(view) {
        if (!VIEWS.includes(view)) return false
        commit({ view })
        return true
      }

      function setSelected(id) {
        if (!state.holdings.some((holding) => holding.id === id)) return false
        commit({ selectedId: id })
        return true
      }

      function setColorMode(colorMode) {
        if (!COLOR_MODES.includes(colorMode)) return false
        commit({ colorMode })
        return true
      }

      function setLabelMode(labelMode) {
        if (!LABEL_MODES.includes(labelMode)) return false
        commit({ labelMode })
        return true
      }

      function setRefreshSec(value) {
        const next = normalizeRefreshSec(value)
        if (next === state.refreshSec) return
        commit({ refreshSec: next })
        startPollTimer()
      }

      return {
        getState: () => state,
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        startPolling,
        stopPolling,
        refresh,
        setHoldings,
        setMode,
        toggleMode,
        setView,
        setSelected,
        setColorMode,
        setLabelMode,
        setRefreshSec,
      }
    }

    const stockStore = createStockStore({
      storage: readBrowserStorage(),
      fetchImpl: typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined,
      now: Date.now,
    })

    function useStockStore() {
      const [snapshot, setSnapshot] = useState(() => stockStore.getState())
      useEffect(() => {
        const sync = () => setSnapshot(stockStore.getState())
        const unsubscribe = stockStore.subscribe(sync)
        sync()
        return unsubscribe
      }, [])
      return snapshot
    }

    function fullBadgeLabel(state, selected, quote, t, localeId = currentLocaleId()) {
      if (state.view === 'stock-daily') {
        if (!selected) return ''
        const code = symbolCode(selected.symbol)
        if (!isChineseLocale(localeId)) return code
        return (quote && quote.name) || selected.name || code
      }
      return state.view === 'account-daily' ? t('badgeAccountDailyLabel') : t('badgeTotalLabel')
    }

    function shortBadgeLabel(state, selected) {
      if (state.view === 'stock-daily') return selected ? symbolCode(selected.symbol) : ''
      return state.view === 'account-daily' ? 'DAY' : 'P/L'
    }

    function badgeLabel(state, selected, quote, t, localeId = currentLocaleId()) {
      if (state.labelMode === 'none') return ''
      if (state.labelMode === 'abbr') return shortBadgeLabel(state, selected)
      return fullBadgeLabel(state, selected, quote, t, localeId)
    }

    function buildStockBadgeTitle(state, holding, quote, t) {
      const name = (quote && quote.name) || holding.name || symbolCode(holding.symbol)
      const code = symbolCode(holding.symbol)
      const lines = [isChineseLocale() ? `${name}（${code}）` : code]
      if (quote) {
        lines.push(
          t('badgeTitleStockPrice', {
            price: formatMoney(quote.price, quote.currency),
            change: formatPercent(quote.changePercent),
          }),
        )
        const today = todayProfitForHolding(holding, quote)
        if (today !== null) {
          lines.push(
            t('badgeTitleStockToday', {
              profit: formatSignedMoney(today, quote.currency),
              quantity: formatQuantity(holding.quantity),
            }),
          )
        } else {
          lines.push(t('badgeTitleNoQuantity'))
        }
        const profit = profitForHolding(holding, quote)
        if (profit !== null) {
          lines.push(
            t('badgeTitleStockPosition', {
              cost: formatMoney(holding.cost, quote.currency),
              profit: formatSignedMoney(profit, quote.currency),
              rate: formatPercent(returnPercentForHolding(holding, quote)),
            }),
          )
        }
        if (quote.time) lines.push(t('badgeTitleTime', { time: formatQuoteTime(quote.time) }))
      } else if (state.status === 'loading') {
        lines.push(t('badgeTitleLoading'))
      } else if (state.status === 'error') {
        lines.push(t('badgeTitleError', { message: errorText(state.error, t) }))
      } else {
        lines.push(t('badgeTitleLoading'))
      }
      lines.push(t('badgeToggleHint'))
      return lines.join('\n')
    }

    function buildDailyBadgeTitle(state, summary, t) {
      const lines = []
      if (summary.mixedDaily) {
        lines.push(t('badgeTitleDailyMixed'))
        for (const bucket of summary.dailyBuckets) {
          lines.push(
            `${bucket.currency}: ${t('badgeTitleValue', {
              profit: formatSignedMoney(bucket.profit, bucket.currency),
              rate: formatPercent(bucket.returnPercent),
            })}`,
          )
        }
      } else if (summary.primaryDaily) {
        const bucket = summary.primaryDaily
        lines.push(
          t('badgeTitleDaily', {
            profit: formatSignedMoney(bucket.profit, bucket.currency),
            rate: formatPercent(bucket.returnPercent),
          }),
        )
      } else if (state.status === 'loading') {
        lines.push(t('badgeTitleLoading'))
      } else if (state.status === 'error') {
        lines.push(t('badgeTitleError', { message: errorText(state.error, t) }))
      } else {
        lines.push(t('badgeTitleNoQuantity'))
      }

      if (
        summary.dailyIncludedCount > 0 &&
        summary.dailyIncludedCount < summary.configuredCount
      ) {
        lines.push(
          t('badgeTitlePartialDaily', {
            included: summary.dailyIncludedCount,
            total: summary.configuredCount,
          }),
        )
      }
      if (state.lastUpdated) {
        lines.push(t('badgeTitleTime', { time: formatClock(state.lastUpdated) }))
      }
      lines.push(t('badgeToggleHint'))
      return lines.join('\n')
    }

    function buildProfitBadgeTitle(state, summary, t) {
      const lines = []
      if (summary.mixedProfit) {
        lines.push(t('badgeTitleMixed'))
        for (const bucket of summary.profitBuckets) {
          lines.push(
            `${bucket.currency}: ${t('badgeTitleValue', {
              profit: formatSignedMoney(bucket.profit, bucket.currency),
              rate: formatPercent(bucket.returnPercent),
            })}`,
          )
        }
      } else if (summary.primaryProfit) {
        const bucket = summary.primaryProfit
        lines.push(
          t('badgeTitleTotal', {
            profit: formatSignedMoney(bucket.profit, bucket.currency),
            rate: formatPercent(bucket.returnPercent),
          }),
        )
        lines.push(t('badgeTitleCost', { cost: formatMoney(bucket.cost, bucket.currency) }))
      } else if (state.status === 'loading') {
        lines.push(t('badgeTitleLoading'))
      } else if (state.status === 'error') {
        lines.push(t('badgeTitleError', { message: errorText(state.error, t) }))
      } else {
        lines.push(t('badgeTitleNoCost'))
      }

      if (
        summary.profitIncludedCount > 0 &&
        summary.profitIncludedCount < summary.configuredCount
      ) {
        lines.push(
          t('badgeTitlePartial', {
            included: summary.profitIncludedCount,
            total: summary.configuredCount,
          }),
        )
      }
      if (state.lastUpdated) {
        lines.push(t('badgeTitleTime', { time: formatClock(state.lastUpdated) }))
      }
      lines.push(t('badgeToggleHint'))
      return lines.join('\n')
    }

    // ---------------------------------------------------------------------
    // Composer dock badge
    // ---------------------------------------------------------------------

    function StockBadge({ t }) {
      const state = useStockStore()

      useEffect(() => {
        stockStore.startPolling()
        return () => stockStore.stopPolling()
      }, [])

      if (state.holdings.length === 0) return null

      const summary = summarizePortfolio(state.holdings, state.quotes)
      const selected = findSelectedHolding(state.holdings, state.selectedId)

      let value
      let toneValue = null
      let title
      const view = state.view

      if (view === 'stock-daily') {
        if (!selected) return null
        const quote = state.quotes[selected.symbol] ?? null
        if (quote) {
          if (state.mode === 'profit') {
            const today = todayProfitForHolding(selected, quote)
            if (today === null) {
              value = t('badgeNoQuantity')
            } else {
              value = formatSignedMoney(today, quote.currency)
              toneValue = today
            }
          } else {
            value = formatPercent(quote.changePercent)
            toneValue = quote.changePercent
          }
        } else if (state.status === 'loading') {
          value = t('badgeLoading')
        } else if (state.status === 'error') {
          value = '—'
        } else {
          value = t('badgeLoading')
        }
        title = buildStockBadgeTitle(state, selected, quote, t)
      } else if (view === 'account-daily') {
        if (summary.mixedDaily) {
          value = t('badgeMixed')
        } else if (summary.primaryDaily) {
          const bucket = summary.primaryDaily
          value =
            state.mode === 'profit'
              ? formatSignedMoney(bucket.profit, bucket.currency)
              : formatPercent(bucket.returnPercent)
          toneValue = bucket.profit
        } else if (state.status === 'loading') {
          value = t('badgeLoading')
        } else if (state.status === 'error') {
          value = '—'
        } else {
          value = t('badgeNoQuantity')
        }
        title = buildDailyBadgeTitle(state, summary, t)
      } else {
        if (summary.mixedProfit) {
          value = t('badgeMixed')
        } else if (summary.primaryProfit) {
          const bucket = summary.primaryProfit
          value =
            state.mode === 'profit'
              ? formatSignedMoney(bucket.profit, bucket.currency)
              : formatPercent(bucket.returnPercent)
          toneValue = bucket.profit
        } else if (state.status === 'loading') {
          value = t('badgeLoading')
        } else if (state.status === 'error') {
          value = '—'
        } else {
          value = t('badgeNoCost')
        }
        title = buildProfitBadgeTitle(state, summary, t)
      }

      const selectedQuote =
        view === 'stock-daily' && selected ? state.quotes[selected.symbol] ?? null : null
      const label = badgeLabel(state, selected, selectedQuote, t)
      const ariaLabel = fullBadgeLabel(state, selected, selectedQuote, t)
      const color =
        toneValue === null
          ? state.colorMode === 'off'
            ? NEUTRAL_COLOR
            : FLAT_COLOR
          : toneColor(toneValue, state.colorMode)

      return h(
        'button',
        {
          type: 'button',
          'data-composer-stat': 'stock-bar',
          'data-stock-view': view,
          className: 'skt-badge',
          title,
          'aria-label': `${ariaLabel} ${value} — ${t('badgeToggleHint')}`,
          onClick: () => {
            stockStore.toggleMode()
          },
          style: {
            order: 9999,
            flex: '0 0 auto',
            minWidth: 0,
            maxWidth: 'min(280px, 70vw)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '1px 7px',
            border: '1px solid var(--dsw-alias-border-l2)',
            borderRadius: 'var(--dsw-radius-sm)',
            background: 'transparent',
            color: 'var(--dsw-alias-label-secondary)',
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: 'calc(var(--dsh-content-font-size-secondary, 13px) - 1px)',
            lineHeight: 'calc(20px + var(--dsh-content-font-delta-secondary, 0px))',
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
          },
        },
        label
          ? h(
              'span',
              {
                style: {
                  flex: '0 1 auto',
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  color: 'var(--dsw-alias-label-secondary)',
                },
              },
              label,
            )
          : null,
        h(
          'span',
          {
            style: {
              flex: 'none',
              color,
              fontWeight: 600,
            },
          },
          value,
        ),
      )
    }

    // ---------------------------------------------------------------------
    // Settings surface
    // ---------------------------------------------------------------------

    function draftFromHoldings(holdings) {
      return holdings.map((holding) => ({
        id: holding.id,
        symbol: holding.symbol,
        name: holding.name,
        quantity: holding.quantity > 0 ? String(holding.quantity) : '',
        cost: holding.cost > 0 ? String(holding.cost) : '',
      }))
    }

    function validateDraft(draft) {
      const rows = []
      const rowErrors = {}
      const seen = new Set()

      for (const row of draft) {
        const raw = String(row.symbol ?? '').trim()
        const symbol = normalizeSymbol(raw)
        if (!raw) {
          rowErrors[row.id] = 'errCodeRequired'
          continue
        }
        if (!symbol) {
          rowErrors[row.id] = 'errCodeInvalid'
          continue
        }
        if (seen.has(symbol)) {
          rowErrors[row.id] = 'errCodeDuplicate'
          continue
        }
        seen.add(symbol)

        const quantity = parseOptionalNonNegative(row.quantity)
        if (!quantity.ok) {
          rowErrors[row.id] = 'errQuantity'
          continue
        }
        const cost = parseOptionalNonNegative(row.cost)
        if (!cost.ok) {
          rowErrors[row.id] = 'errCost'
          continue
        }

        rows.push({
          id: row.id,
          symbol,
          name: row.name,
          quantity: quantity.value,
          cost: cost.value,
        })
      }

      return { rows, rowErrors }
    }

    function StockSettings({ t }) {
      const state = useStockStore()
      const [draft, setDraft] = useState(() => draftFromHoldings(state.holdings))
      const [rowErrors, setRowErrors] = useState({})
      const [formError, setFormError] = useState(null)
      const [notice, setNotice] = useState(null)
      const holdingsConfigKey = state.holdings
        .map((holding) => `${holding.id}\u0000${holding.symbol}\u0000${holding.quantity}\u0000${holding.cost}`)
        .join('\u0001')

      useEffect(() => {
        stockStore.startPolling()
        return () => stockStore.stopPolling()
      }, [])

      useEffect(() => {
        setDraft(draftFromHoldings(state.holdings))
        setRowErrors({})
      }, [holdingsConfigKey])

      function clearRowError(id) {
        setRowErrors((previous) => {
          if (!(id in previous)) return previous
          const next = { ...previous }
          delete next[id]
          return next
        })
      }

      function updateRow(id, patch) {
        setDraft((previous) => previous.map((row) => (row.id === id ? { ...row, ...patch } : row)))
        clearRowError(id)
        setNotice(null)
        setFormError(null)
      }

      function addRow() {
        if (draft.length >= MAX_HOLDINGS) {
          setFormError('errMaxHoldings')
          return
        }
        setDraft((previous) => [
          ...previous,
          { id: newHoldingId(), symbol: '', name: '', quantity: '', cost: '' },
        ])
        setFormError(null)
        setNotice(null)
      }

      function removeRow(id) {
        setDraft((previous) => previous.filter((row) => row.id !== id))
        clearRowError(id)
        setFormError(null)
        setNotice(null)
      }

      function handleSave() {
        const { rows, rowErrors: nextErrors } = validateDraft(draft)
        setRowErrors(nextErrors)
        if (Object.keys(nextErrors).length > 0) {
          setFormError('errFixRows')
          setNotice(null)
          return
        }
        stockStore.setHoldings(rows)
        setFormError(null)
        setNotice('noticeSaved')
      }

      function handleRefresh() {
        void stockStore.refresh()
        setNotice(null)
      }

      const summary = summarizePortfolio(state.holdings, state.quotes)
      const selected = findSelectedHolding(state.holdings, state.selectedId)
      const statusText =
        state.status === 'loading'
          ? t('statusLoading')
          : state.status === 'ok'
            ? t('statusUpdated', { time: formatClock(state.lastUpdated) })
            : state.status === 'error'
              ? t('statusError', { message: errorText(state.error, t) })
              : t('statusIdle')
      const statusClass =
        state.status === 'error' ? ' error' : state.status === 'ok' ? ' ok' : ''
      const formErrorText = formError ? t(formError) : null

      const rows = draft.map((row) => {
        const symbol = normalizeSymbol(row.symbol)
        const quote = symbol ? state.quotes[symbol] ?? null : null
        const isMissing = Boolean(symbol) && state.missing.includes(symbol)
        const rowError = rowErrors[row.id] ?? null
        const quantityResult = parseOptionalNonNegative(row.quantity)
        const costResult = parseOptionalNonNegative(row.cost)
        const profit =
          quote && quantityResult.ok && costResult.ok
            ? (quote.price - costResult.value) * quantityResult.value
            : null
        const canShowProfit =
          quote &&
          quantityResult.ok &&
          costResult.ok &&
          quantityResult.value > 0 &&
          costResult.value > 0

        let quoteNode
        if (quote) {
          const returnPercent = returnPercentForHolding(
            { quantity: quantityResult.value, cost: costResult.value },
            quote,
          )
          let secondary
          if (isMissing) {
            secondary = h('span', { className: 'skt-quote-sub' }, t('quoteNotFound'))
          } else if (canShowProfit) {
            secondary = h(
              'span',
              { className: `skt-quote-sub ${toneClass(profit, state.colorMode)}` },
              `${formatSignedMoney(profit, quote.currency)} · ${formatPercent(returnPercent)}`,
            )
          } else {
            secondary = h('span', { className: 'skt-quote-sub' }, t('profitUnavailable'))
          }

          quoteNode = h(
            'div',
            {
              className: 'skt-quote',
              title: quote.time ? t('badgeTitleTime', { time: formatQuoteTime(quote.time) }) : undefined,
            },
            h(
              'span',
              { className: 'skt-quote-main' },
              formatMoney(quote.price, quote.currency),
              ' ',
              h('span', { className: toneClass(quote.changePercent, state.colorMode) }, formatPercent(quote.changePercent)),
            ),
            secondary,
          )
        } else if (isMissing) {
          quoteNode = h('span', { className: 'skt-muted' }, t('quoteNotFound'))
        } else if (state.status === 'loading') {
          quoteNode = h('span', { className: 'skt-muted' }, t('quoteLoading'))
        } else {
          quoteNode = h('span', { className: 'skt-muted' }, t('quoteAfterSave'))
        }

        return h(
          'div',
          { key: row.id, className: 'skt-item' },
          h(
            'div',
            { className: 'skt-row' },
            h(
              'label',
              { className: 'skt-code' },
              h('input', {
                className: 'skt-input',
                type: 'text',
                value: row.symbol,
                placeholder: t('codePlaceholder'),
                autoComplete: 'off',
                spellCheck: false,
                'aria-label': t('colCode'),
                'aria-invalid': rowError === 'errCodeRequired' || rowError === 'errCodeInvalid' || rowError === 'errCodeDuplicate',
                onChange: (event) => updateRow(row.id, { symbol: event.target.value }),
              }),
              h(
                'span',
                { className: 'skt-name' },
                (quote && quote.name) || row.name || t('nameUnknown'),
              ),
            ),
            h('input', {
              className: 'skt-input',
              type: 'number',
              min: 0,
              step: 'any',
              inputMode: 'decimal',
              value: row.quantity,
              placeholder: t('quantityPlaceholder'),
              'aria-label': t('colQuantity'),
              'aria-invalid': rowError === 'errQuantity',
              onChange: (event) => updateRow(row.id, { quantity: event.target.value }),
            }),
            h('input', {
              className: 'skt-input',
              type: 'number',
              min: 0,
              step: 'any',
              inputMode: 'decimal',
              value: row.cost,
              placeholder: t('costPlaceholder'),
              'aria-label': t('colCost'),
              'aria-invalid': rowError === 'errCost',
              onChange: (event) => updateRow(row.id, { cost: event.target.value }),
            }),
            quoteNode,
            h(
              'button',
              {
                type: 'button',
                className: 'skt-remove',
                title: t('remove'),
                'aria-label': t('remove'),
                onClick: () => removeRow(row.id),
              },
              '×',
            ),
          ),
          rowError
            ? h('div', { className: 'skt-row-error', role: 'alert' }, t(rowError))
            : null,
        )
      })

      const refreshDisabled = state.holdings.length === 0 || state.loading

      return h(
        'section',
        { className: 'skt-root', 'data-stock-bar-settings': '' },
        h('style', null, SETTINGS_CSS),
        h(
          'header',
          { className: 'skt-header' },
          h('h2', { className: 'skt-title' }, t('brand')),
          h('p', { className: 'skt-intro' }, t('intro')),
        ),
        h(
          'div',
          { className: 'skt-card' },
          h(
            'div',
            { className: 'skt-card-head' },
            h('h3', { className: 'skt-section-title' }, t('holdingsTitle')),
            h(
              'button',
              {
                type: 'button',
                className: 'skt-btn',
                disabled: draft.length >= MAX_HOLDINGS,
                onClick: addRow,
              },
              t('addHolding'),
            ),
          ),
          h('p', { className: 'skt-hint' }, t('holdingsHint')),
          draft.length === 0
            ? h('div', { className: 'skt-empty' }, t('emptyHoldings'))
            : h(
                'div',
                { className: 'skt-table' },
                h(
                  'div',
                  { className: 'skt-row-head' },
                  h('span', null, t('colCode')),
                  h('span', null, t('colQuantity')),
                  h('span', null, t('colCost')),
                  h('span', null, t('colQuote')),
                  h('span', null, ''),
                ),
                rows,
              ),
          h('p', { className: 'skt-hint' }, t('costHint')),
          formErrorText
            ? h('p', { className: 'skt-status error', role: 'alert' }, formErrorText)
            : null,
          h(
            'div',
            { className: 'skt-actions' },
            h(
              'button',
              { type: 'button', className: 'skt-btn', onClick: handleSave },
              t('saveHoldings'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'skt-btn',
                disabled: refreshDisabled,
                onClick: handleRefresh,
              },
              state.loading ? t('refreshing') : t('refreshNow'),
            ),
            h('span', { className: `skt-status${statusClass}`, role: 'status' }, statusText),
          ),
          state.missing.length > 0
            ? h(
                'p',
                { className: 'skt-status error' },
                t('statusMissing', {
                  symbols: state.missing.map((symbol) => symbolCode(symbol)).join('、'),
                }),
              )
            : null,
          notice !== null
            ? h('p', { className: 'skt-notice', role: 'status' }, t(notice))
            : null,
        ),
        h(
          'div',
          { className: 'skt-card' },
          h(
            'div',
            { className: 'skt-card-head' },
            h('h3', { className: 'skt-section-title' }, t('displayTitle')),
          ),
          h(
            'div',
            { className: 'skt-grid' },
            h(
              'label',
              { className: 'skt-field' },
              h('span', null, t('viewLabel')),
              h(
                'select',
                {
                  className: 'skt-input',
                  value: state.view,
                  onChange: (event) => stockStore.setView(event.target.value),
                },
                h('option', { value: 'stock-daily' }, t('viewStockDaily')),
                h('option', { value: 'account-daily' }, t('viewAccountDaily')),
                h('option', { value: 'total-profit' }, t('viewTotalProfit')),
              ),
            ),
            h(
              'div',
              { className: 'skt-field' },
              h('span', null, t('modeLabel')),
              h(
                'div',
                { className: 'skt-segment', role: 'group', 'aria-label': t('modeLabel') },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'skt-seg-btn',
                    'aria-pressed': state.mode === 'percent',
                    onClick: () => stockStore.setMode('percent'),
                  },
                  t('modePercent'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'skt-seg-btn',
                    'aria-pressed': state.mode === 'profit',
                    onClick: () => stockStore.setMode('profit'),
                  },
                  t('modeProfit'),
                ),
              ),
            ),
            state.view === 'stock-daily'
              ? h(
                  'label',
                  { className: 'skt-field' },
                  h('span', null, t('primaryLabel')),
                  h(
                    'select',
                    {
                      className: 'skt-input',
                      value: selected?.id ?? '',
                      disabled: state.holdings.length === 0,
                      onChange: (event) => {
                        if (!stockStore.setSelected(event.target.value)) return
                      },
                    },
                    state.holdings.length === 0
                      ? h('option', { value: '' }, t('primaryNone'))
                      : state.holdings.map((holding) =>
                          h(
                            'option',
                            { key: holding.id, value: holding.id },
                            holdingOptionLabel(holding, state.quotes[holding.symbol]),
                          ),
                        ),
                  ),
                )
              : null,
            h(
              'label',
              { className: 'skt-field' },
              h('span', null, t('labelModeLabel')),
              h(
                'select',
                {
                  className: 'skt-input',
                  value: state.labelMode,
                  onChange: (event) => stockStore.setLabelMode(event.target.value),
                },
                h('option', { value: 'full' }, t('labelFull')),
                h('option', { value: 'abbr' }, t('labelAbbr')),
                h('option', { value: 'none' }, t('labelNone')),
              ),
            ),
            h(
              'label',
              { className: 'skt-field' },
              h('span', null, t('colorModeLabel')),
              h(
                'select',
                {
                  className: 'skt-input',
                  value: state.colorMode,
                  onChange: (event) => stockStore.setColorMode(event.target.value),
                },
                h('option', { value: 'cn' }, t('colorCn')),
                h('option', { value: 'us' }, t('colorUs')),
                h('option', { value: 'off' }, t('colorOff')),
              ),
            ),
            h(
              'label',
              { className: 'skt-field' },
              h('span', null, t('intervalLabel')),
              h(
                'select',
                {
                  className: 'skt-input',
                  value: state.refreshSec,
                  onChange: (event) => stockStore.setRefreshSec(Number(event.target.value)),
                },
                REFRESH_OPTIONS.map((seconds) =>
                  h(
                    'option',
                    { key: seconds, value: seconds },
                    t('intervalOption', { seconds }),
                  ),
                ),
              ),
            ),
          ),
          h('p', { className: 'skt-hint' }, t('displayHint')),
          h('p', { className: 'skt-hint' }, t('styleHint')),
          summary.mixedProfit || summary.mixedDaily
            ? h('p', { className: 'skt-hint' }, t('mixedHint'))
            : null,
          h('p', { className: 'skt-hint' }, t('intervalHint')),
          h('p', { className: 'skt-hint' }, t('sourceNote')),
        ),
      )
    }

    // ---------------------------------------------------------------------
    // Locale dictionaries and plugin registration
    // ---------------------------------------------------------------------

    const LOCALE_ZH = {
      brand: '股票行情',
      intro: '在输入框下方状态栏的右侧显示所选股票当日涨跌、总账户当日涨跌或总盈亏。行情来自腾讯财经公开接口；点击底部的读数可在比例和金额之间切换。',
      holdingsTitle: '持仓配置',
      holdingsHint: '支持 A 股、港股和美股，可填 600519、000001、430047、hk00700 或 usAAPL；6 位 A 股代码会自动识别交易所。',
      addHolding: '添加持仓',
      emptyHoldings: '还没有持仓。点击“添加持仓”，填写股票代码、数量和成本价。',
      colCode: '股票代码',
      colQuantity: '数量（股）',
      colCost: '成本价（每股）',
      colQuote: '现价 / 涨跌 / 盈亏',
      codePlaceholder: '如 600519 / hk00700',
      quantityPlaceholder: '如 100',
      costPlaceholder: '如 1500.00',
      nameUnknown: '保存后获取名称',
      remove: '移除',
      saveHoldings: '保存持仓',
      refreshNow: '刷新行情',
      refreshing: '刷新中…',
      noticeSaved: '持仓已保存',
      costHint: '盈亏金额 =（现价 - 成本价）× 数量，不扣佣金和税费；总盈亏只统计填写了数量和成本价的持仓，总账户当日涨跌只需要数量。',
      quoteAfterSave: '保存后显示行情',
      quoteNotFound: '未找到行情',
      quoteLoading: '获取中…',
      profitUnavailable: '未设置数量或成本',
      statusIdle: '保存持仓后开始获取行情',
      statusLoading: '正在获取行情…',
      statusUpdated: '行情已更新 · {time}',
      statusError: '行情刷新失败：{message}',
      statusMissing: '部分代码未找到行情：{symbols}',
      displayTitle: '显示设置',
      viewLabel: '显示内容',
      viewStockDaily: '所选股票当日涨跌',
      viewAccountDaily: '总账户当日涨跌',
      viewTotalProfit: '总盈亏',
      primaryLabel: '选择股票',
      primaryNone: '暂无持仓',
      modeLabel: '数值格式',
      modePercent: '比例',
      modeProfit: '金额',
      labelModeLabel: '标签',
      labelFull: '完整',
      labelAbbr: '英文缩写',
      labelNone: '隐藏',
      colorModeLabel: '涨跌颜色',
      colorCn: '红涨绿跌',
      colorUs: '绿涨红跌',
      colorOff: '关闭颜色',
      intervalLabel: '刷新间隔',
      intervalOption: '每 {seconds} 秒',
      displayHint: '点击底部读数切换比例 / 金额。“总账户当日涨跌”按昨收市值加权；“总盈亏”按持仓成本加权。',
      styleHint: '标签可隐藏或改用英文缩写（DAY / P/L / 股票代码）；颜色可关闭，或设为绿涨红跌。',
      mixedHint: '不同币种的持仓不会直接相加；汇总视图显示“多币种”，悬停可查看各币种小计。',
      intervalHint: '最小 5 秒；页面隐藏时暂停请求，重新可见时立即刷新。',
      sourceNote: '行情来自腾讯财经公开接口，可能有延迟，仅供查看，不构成投资建议。',
      errCodeRequired: '请填写股票代码',
      errCodeInvalid: '代码格式无效',
      errCodeDuplicate: '同一股票重复添加',
      errQuantity: '数量应为不小于 0 的数字',
      errCost: '成本价应为不小于 0 的数字',
      errMaxHoldings: '最多只能添加 20 只股票',
      errFixRows: '请先修正标红的持仓配置',
      badgeTotalLabel: '总盈亏',
      badgeAccountDailyLabel: '账户今日',
      badgeMixed: '多币种',
      badgeTitleTotal: '总盈亏 {profit}（{rate}）',
      badgeTitleDaily: '总账户今日 {profit}（{rate}）',
      badgeTitleDailyMixed: '总账户今日（多币种，未换算）',
      badgeTitleValue: '{profit}（{rate}）',
      badgeTitleCost: '总成本 {cost}',
      badgeTitleMixed: '总盈亏（多币种，未换算）',
      badgeTitlePartial: '已汇总 {included}/{total} 只；其余持仓缺少数量、成本价或行情',
      badgeTitlePartialDaily: '已汇总 {included}/{total} 只；其余持仓缺少数量或行情',
      badgeTitleStockPrice: '现价 {price} · 今日 {change}',
      badgeTitleStockToday: '今日盈亏 {profit}（持仓 {quantity} 股）',
      badgeTitleStockPosition: '持仓成本 {cost} · 总盈亏 {profit}（{rate}）',
      badgeTitleNoQuantity: '填写数量后可查看今日盈亏',
      badgeTitleNoCost: '填写数量与成本价后可查看盈亏',
      badgeTitleTime: '行情时间 {time}',
      badgeTitleError: '行情更新失败：{message}',
      badgeTitleLoading: '正在获取行情…',
      badgeToggleHint: '点击切换比例 / 金额',
      badgeLoading: '获取中',
      badgeNoCost: '未设成本',
      badgeNoQuantity: '未设数量',
      errorNetwork: '无法连接行情服务器',
      errorTimeout: '行情请求超时',
      errorHttp: '行情服务器返回 HTTP {status}',
      errorNotFound: '没有找到该代码的行情',
      errorParse: '行情数据格式异常',
      errorGeneric: '发生未知错误',
    }

    const LOCALE_EN = {
      brand: 'Stock Bar',
      intro: 'Shows the selected stock, total account daily change, or total P/L on the right side of the composer status bar. Quotes come from Tencent Finance; click the readout to switch between percentage and amount.',
      holdingsTitle: 'Holdings',
      holdingsHint: 'Supports A-shares, Hong Kong and US stocks. Enter 600519, 000001, 430047, hk00700, or usAAPL; six-digit A-share codes are routed automatically.',
      addHolding: 'Add holding',
      emptyHoldings: 'No holdings yet. Click “Add holding” and enter a stock code, quantity, and cost.',
      colCode: 'Stock code',
      colQuantity: 'Quantity (shares)',
      colCost: 'Cost per share',
      colQuote: 'Price / Change / P/L',
      codePlaceholder: 'e.g. 600519 / hk00700',
      quantityPlaceholder: 'e.g. 100',
      costPlaceholder: 'e.g. 1500.00',
      nameUnknown: 'Name appears after saving',
      remove: 'Remove',
      saveHoldings: 'Save holdings',
      refreshNow: 'Refresh quotes',
      refreshing: 'Refreshing…',
      noticeSaved: 'Holdings saved',
      costHint: 'P/L = (price - cost) × quantity, before fees and taxes. Total P/L needs quantity and cost; the account daily change only needs quantity.',
      quoteAfterSave: 'Save to show quotes',
      quoteNotFound: 'Quote not found',
      quoteLoading: 'Loading…',
      profitUnavailable: 'Set quantity and cost',
      statusIdle: 'Save holdings to start fetching quotes',
      statusLoading: 'Fetching quotes…',
      statusUpdated: 'Quotes updated · {time}',
      statusError: 'Quote refresh failed: {message}',
      statusMissing: 'Some codes were not found: {symbols}',
      displayTitle: 'Display',
      viewLabel: 'Display content',
      viewStockDaily: 'Selected stock — today',
      viewAccountDaily: 'Total account — today',
      viewTotalProfit: 'Total P/L',
      primaryLabel: 'Selected stock',
      primaryNone: 'No holdings',
      modeLabel: 'Value format',
      modePercent: 'Percent',
      modeProfit: 'Amount',
      labelModeLabel: 'Label',
      labelFull: 'Full',
      labelAbbr: 'Abbreviated',
      labelNone: 'Hidden',
      colorModeLabel: 'Price color',
      colorCn: 'Red up / green down',
      colorUs: 'Green up / red down',
      colorOff: 'No color',
      intervalLabel: 'Refresh interval',
      intervalOption: 'Every {seconds}s',
      displayHint: 'Click the readout to switch percent / amount. The account daily change is weighted by previous-close value; total P/L is weighted by cost.',
      styleHint: 'The label can be hidden or shortened to English abbreviations (DAY / P/L / ticker). Color can be turned off or switched to green-up / red-down.',
      mixedHint: 'Holdings in different currencies are not added together; aggregate views show “Multi-currency” and the tooltip lists each currency subtotal.',
      intervalHint: 'Minimum 5 seconds. Requests pause while the page is hidden and refresh as soon as it is visible again.',
      sourceNote: 'Quotes come from Tencent Finance. They may be delayed and are for information only, not investment advice.',
      errCodeRequired: 'Enter a stock code',
      errCodeInvalid: 'Invalid stock code',
      errCodeDuplicate: 'This stock is already listed',
      errQuantity: 'Quantity must be a number ≥ 0',
      errCost: 'Cost must be a number ≥ 0',
      errMaxHoldings: 'Up to 20 stocks can be added',
      errFixRows: 'Fix the highlighted holding rows first',
      badgeTotalLabel: 'Total P/L',
      badgeAccountDailyLabel: 'Today P/L',
      badgeMixed: 'Multi-currency',
      badgeTitleTotal: 'Total P/L {profit} ({rate})',
      badgeTitleDaily: 'Today P/L {profit} ({rate})',
      badgeTitleDailyMixed: 'Today P/L (multiple currencies, not converted)',
      badgeTitleValue: '{profit} ({rate})',
      badgeTitleCost: 'Total cost {cost}',
      badgeTitleMixed: 'Total P/L (multiple currencies, not converted)',
      badgeTitlePartial: 'Aggregated {included}/{total} holdings; others lack quantity, cost, or a quote',
      badgeTitlePartialDaily: 'Aggregated {included}/{total} holdings; others lack quantity or a quote',
      badgeTitleStockPrice: 'Price {price} · Today {change}',
      badgeTitleStockToday: 'Today P/L {profit} ({quantity} shares)',
      badgeTitleStockPosition: 'Cost {cost} · Total P/L {profit} ({rate})',
      badgeTitleNoQuantity: "Enter quantity to see today's P/L",
      badgeTitleNoCost: 'Enter quantity and cost to see P/L',
      badgeTitleTime: 'Quote time {time}',
      badgeTitleError: 'Quote update failed: {message}',
      badgeTitleLoading: 'Fetching quotes…',
      badgeToggleHint: 'Click to switch percent / amount',
      badgeLoading: 'Loading',
      badgeNoCost: 'No cost',
      badgeNoQuantity: 'No quantity',
      errorNetwork: 'Could not reach the quote server',
      errorTimeout: 'Quote request timed out',
      errorHttp: 'Quote server returned HTTP {status}',
      errorNotFound: 'No quote found for this code',
      errorParse: 'Unexpected quote payload',
      errorGeneric: 'Something went wrong',
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        localeService = ctx.locale
        ctx.effect(
          () =>
            ctx.locale.register(NS, {
              zh: LOCALE_ZH,
              en: LOCALE_EN,
            }),
          'stock-bar: locale',
        )

        ctx.slots.inject('conversation.composer.dock', () =>
          ctx.slots.register(
            {
              name: 'conversation.composer.dock',
              id: 'stock-bar',
              order: 100,
              locale: NS,
            },
            StockBadge,
          ),
        )

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            {
              name: 'settings.section',
              id: 'stock-bar',
              order: 60,
              label: () => (isChineseLocale() ? '股票行情' : 'Stock Bar'),
              locale: NS,
            },
            StockSettings,
          ),
        )
      },
      // Exported for local logic tests; the plugin loader only consumes apply/inject.
      normalizeSymbol,
      symbolCode,
      sanitizeHoldings,
      parseQuoteText,
      formatMoney,
      formatSignedMoney,
      formatPercent,
      formatQuantity,
      formatQuoteTime,
      profitForHolding,
      todayProfitForHolding,
      returnPercentForHolding,
      findSelectedHolding,
      holdingOptionLabel,
      badgeLabel,
      fullBadgeLabel,
      toneClass,
      toneColor,
      createStockStore,
      stockStore,
      summarizePortfolio,
      VIEWS,
      COLOR_MODES,
      LABEL_MODES,
      validateDraft,
      LOCALE_ZH,
      LOCALE_EN,
      StockBadge,
      StockSettings,
      PLUGIN_VERSION,
    }
  },
})
