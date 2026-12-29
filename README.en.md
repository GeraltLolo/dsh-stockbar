# Stock Bar

[中文](README.md)

[![npm](https://img.shields.io/npm/v/@geraltlolo/dsh-stockbar)](https://www.npmjs.com/package/@geraltlolo/dsh-stockbar)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![dsh-plugin](https://img.shields.io/badge/dsh-plugin-web-6b7280)](https://github.com/GeraltLolo/dsh-stockbar)

A compact DeepSeek Harness status-bar widget for your holdings. It shows one of:

- the selected stock's daily change
- the total account's daily change
- total P/L against your cost

Every view can be displayed as a percentage or an amount.

![Settings](https://raw.githubusercontent.com/GeraltLolo/dsh-stockbar/main/assets/screenshot-1.png)

![Status-bar readout](https://raw.githubusercontent.com/GeraltLolo/dsh-stockbar/main/assets/screenshot-2.png)

## Features

- One compact readout on the same row as the composer status bar.
- Choose what to display:
  - **Selected stock — today**: one selected stock's daily change or today's P/L amount
  - **Total account — today**: combined daily change across holdings, weighted by previous-close value
  - **Total P/L**: combined P/L against cost, weighted by cost
- Configure multiple holdings: stock code, quantity, and cost per share.
- Supports A-shares, Hong Kong, and US stocks.
- Click the readout to switch between percent and amount.
- Label style: full, abbreviated, or hidden.
- Color mode: red up / green down, green up / red down, or no color.
- Refresh interval: 5 / 10 / 15 / 30 / 60 seconds.
- Requests pause while the page is hidden and resume when visible; multiple holdings are batched into one request.
- English and Chinese UI. English mode uses `Today P/L`, `Total P/L`, and stock tickers.

## Install

Requires DeepSeek Harness `0.2.1-rc.2` or newer and Node.js 20+.

```powershell
dsh plugin --profile web add '@geraltlolo/dsh-stockbar'
```

Or open **Plugins** in DeepSeek Harness, choose **Add plugin**, enter `@geraltlolo/dsh-stockbar`, then enable it.

> A just-published version may not be selected automatically within the first 24 hours because of pnpm's release-age policy. To try this exact release immediately:
>
> ```powershell
> dsh plugin --profile web add '@geraltlolo/dsh-stockbar@0.1.0'
> ```

Refresh the page after installation if the plugin does not appear immediately; restart `dsh web` if the host does not hot-load it.

## Use

1. Open **Settings → Stock Bar** (Chinese UI: **设置 → 股票行情**).
2. Click **Add holding**, enter a stock code, quantity, and cost per share, then save.
3. In **Display**, choose:
   - **Display content**: Selected stock — today / Total account — today / Total P/L
   - **Selected stock** (shown for the selected-stock view)
   - **Value format**: Percent / Amount
   - **Label**: Full / Abbreviated / Hidden
   - **Price color**: Red up / green down / Green up / red down / No color
   - **Refresh interval**
4. Click the readout to switch between percent and amount.

### Stock codes

Six-digit A-share codes are routed automatically:

- `6xxxxx`, `5xxxxx`, `900xxx` → Shanghai
- `0xxxxx`, `1xxxxx`, `2xxxxx`, `3xxxxx` → Shenzhen
- `4xxxxx`, `8xxxxx`, `920xxx` → Beijing

Other forms:

- `hk00700` or `00700` → Hong Kong
- `usAAPL` or `AAPL` → US
- Keep an explicit prefix to force a market, for example `sh000001`

### Abbreviations

| View | Abbreviation |
| --- | --- |
| Selected stock — today | Stock ticker, e.g. `600519`, `AAPL` |
| Total account — today | `DAY` |
| Total P/L | `P/L` |

## Calculation

```text
position P/L = (current price - cost per share) × quantity
position return = (current price - cost per share) / cost per share
total P/L = Σ position P/L
total return = total P/L / Σ (cost per share × quantity)

today's position P/L = (current price - previous close) × quantity
account today's P/L = Σ today's position P/L
account today's return = account today's P/L / Σ (previous close × quantity)
```

- Total P/L includes only holdings with quantity, cost, and a live quote.
- Total account daily change needs quantity and a quote, but not cost.
- The selected stock's percentage does not need quantity; its amount does.
- Fees and taxes are not included.
- Amounts use the quote currency (CNY, HKD, or USD). Different currencies are not added together; aggregate views show **Multi-currency** and list each currency subtotal in the tooltip.

## Data source and privacy

Quotes come from `https://qt.gtimg.cn/q=` (Tencent Finance). It is a public web quote endpoint, not a commercial API with an SLA; it may be delayed, rate-limited, or changed. The plugin cannot guarantee uninterrupted availability.

- Each refresh is sent directly from the current user's browser to Tencent; there is no author-operated proxy server.
- Requests contain only the configured stock codes. Quantity, cost, and holdings remain in the user's browser storage.
- No requests are sent while the page is hidden, when there are no holdings, or after the page is closed.

Quotes are for information only and are not investment advice.

## Development

```powershell
npm test
```

The tests cover symbol normalization, quote parsing, position and aggregate math, today's-change math, currency separation, persistence, label and color options, refresh failure behavior, and plugin registration.

## License

[MIT](LICENSE)
