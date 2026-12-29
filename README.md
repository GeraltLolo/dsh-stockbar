# Stock Bar · DSH 状态栏持仓行情

[English](README.en.md)

[![npm](https://img.shields.io/npm/v/@geraltlolo/dsh-stockbar)](https://www.npmjs.com/package/@geraltlolo/dsh-stockbar)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![dsh-plugin](https://img.shields.io/badge/dsh-plugin-web-6b7280)](https://github.com/GeraltLolo/dsh-stockbar)

一个安装在 DeepSeek Harness 输入框状态栏右侧的持仓盈亏小组件：

- 看**所选股票的当日涨跌**
- 看**所有持仓的当日合计**
- 看**相对持仓成本的总盈亏**
- 所有读数都支持在「比例」和「金额」之间切换

![设置界面](https://raw.githubusercontent.com/GeraltLolo/dsh-stockbar/main/assets/screenshot-1.png)

![底部读数](https://raw.githubusercontent.com/GeraltLolo/dsh-stockbar/main/assets/screenshot-2.png)

## 功能

- 紧凑的状态栏读数，和原状态栏同一行，右侧显示。
- 三种显示内容：
  - **所选股票当日涨跌**：选定一只股票，看它的当日涨跌幅或当日盈亏金额。
  - **总账户当日涨跌**：所有持仓的当日涨跌合计；比例按昨收市值加权。
  - **总盈亏**：相对买入成本的总盈亏；比例按持仓成本加权。
- 支持多只持仓：股票代码、数量、每股成本。
- 支持 A 股、港股、美股。
- 数值格式：比例 / 金额；点击底部读数即可切换。
- 标签：完整 / 英文缩写 / 隐藏。
- 涨跌颜色：红涨绿跌 / 绿涨红跌 / 关闭颜色。
- 可选刷新间隔：5 / 10 / 15 / 30 / 60 秒。
- 页面隐藏时暂停请求，重新可见时立即刷新；多个持仓合并为一次请求。
- 中文 / 英文界面。英文界面使用 `Today P/L`、`Total P/L` 和股票代码。
- 刷新失败时保留上一次行情。

## 安装

需要 DeepSeek Harness `0.2.1-rc.2` 或更新版本，以及 Node.js 20+。

```powershell
dsh plugin --profile web add '@geraltlolo/dsh-stockbar'
```

也可以在 DeepSeek Harness 的 **插件** 页面选择「添加插件」，输入 `@geraltlolo/dsh-stockbar` 安装，然后启用。

> 刚发布的版本可能在 24 小时内不会被自动安装（pnpm 的发布时长策略）。要立即试用指定版本：
>
> ```powershell
> dsh plugin --profile web add '@geraltlolo/dsh-stockbar@0.1.0'
> ```

安装后如果页面没有立刻出现插件，刷新页面；宿主未热加载时重启 `dsh web`。

## 使用

1. 打开 **设置 → 股票行情**（英文界面为 **Settings → Stock Bar**）。
2. 点击「添加持仓」，输入股票代码、数量、成本价，然后保存。
3. 在「显示设置」中选择：
   - 显示内容：所选股票当日涨跌 / 总账户当日涨跌 / 总盈亏
   - 选择股票（选中「所选股票当日涨跌」时显示）
   - 数值格式：比例 / 金额
   - 标签：完整 / 英文缩写 / 隐藏
   - 涨跌颜色：红涨绿跌 / 绿涨红跌 / 关闭颜色
   - 刷新间隔
4. 点击底部读数即可在比例和金额之间切换。

### 股票代码

六位 A 股代码会自动识别交易所：

- `6xxxxx`、`5xxxxx`、`900xxx` → 上海
- `0xxxxx`、`1xxxxx`、`2xxxxx`、`3xxxxx` → 深圳
- `4xxxxx`、`8xxxxx`、`920xxx` → 北京

其他形式：

- `hk00700` 或 `00700` → 港股
- `usAAPL` 或 `AAPL` → 美股
- 需要强制指定市场时可写前缀，例如 `sh000001`

### 英文缩写

| 显示内容 | 英文缩写 |
| --- | --- |
| 所选股票当日涨跌 | 股票代码，如 `600519`、`AAPL` |
| 总账户当日涨跌 | `DAY` |
| 总盈亏 | `P/L` |

## 计算方式

```text
单只持仓盈亏 =（现价 - 成本价）× 数量
单只持仓收益率 =（现价 - 成本价）÷ 成本价
总盈亏 = Σ 单只持仓盈亏
总收益率 = 总盈亏 ÷ Σ（成本价 × 数量）

单只当日盈亏 =（现价 - 昨收）× 数量
总账户当日盈亏 = Σ 单只当日盈亏
总账户当日涨跌幅 = 总账户当日盈亏 ÷ Σ（昨收 × 数量）
```

- 「总盈亏」只统计同时填写了数量和成本价、且有行情的持仓。
- 「总账户当日涨跌」只需要数量和行情，不要求填写成本价。
- 所选股票的比例不需要数量；金额需要数量。
- 不扣佣金和税费。
- 金额单位为行情币种（CNY / HKD / USD）。不同币种不会直接相加；汇总视图会显示「多币种」并提示各币种小计。

## 数据源与隐私

行情来自腾讯财经公开接口 `https://qt.gtimg.cn/q=`。这是公开的网页行情接口，不是带 SLA 的正式商业 API，可能延迟、限流或调整，插件无法保证始终可用。

- 每次刷新由**当前用户的浏览器**直接请求腾讯，不经过作者的中转服务器。
- 请求只包含配置的股票代码；数量、成本和持仓保存在用户浏览器的本地存储中。
- 页面隐藏、没有持仓或关闭页面时不请求。

行情仅供查看，不构成投资建议。

## 开发

```powershell
npm test
```

测试覆盖代码规范化、行情解析、持仓与汇总计算、当日涨跌计算、币种隔离、配置持久化、标签 / 颜色选项、刷新失败降级和插件注册。

## 许可

[MIT](LICENSE)
