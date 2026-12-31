# What Daylog is built with

Daylog's own code is under the GNU General Public License, version 3 ([LICENSE](LICENSE)). These parts were made by others and keep their own licences:

| Part | From | Licence |
|---|---|---|
| `speech-engine.wasm`, `speech-engine-relaxed.wasm`, the language files of "Write down what I say" (fetched from the daylog-models page) and the files that find line breaks and tell languages apart | [TinyASR](https://github.com/dkaraush/tinyasr) by the Telegram team, built from commit `c2e03f26`; language files from [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) at revision `0b8ad96c`, unchanged, cut into pieces | Apache 2.0 |
| The speech those language files learned from | mainly [YODAS v3](https://huggingface.co/datasets/espnet/yodas3) and other public sets named by TinyASR | CC BY 3.0 and others |
| The file that finds where somebody speaks | [Silero VAD](https://github.com/snakers4/silero-vad) | MIT |
| `libs/jspdf.min.js` | [jsPDF 2.5.1](https://github.com/parallax/jsPDF/tree/v2.5.1) by James Hall, yWorks and others | MIT |
| `libs/qrcode.js` | [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase | MIT |
| `fonts/twemoji.woff2` | [Twemoji](https://github.com/jdecked/twemoji), graphics by Twitter and contributors, as a font | CC BY 4.0 (graphics), MIT (code) |
| `fonts/self/`, `site/fonts/` | DM Sans, Sora, Unbounded, Newsreader, Cormorant, Bricolage Grotesque, Fredoka, Fraunces and Doto, from [Google Fonts](https://github.com/google/fonts) | SIL Open Font License 1.1 |
| Line icons | drawn after [Lucide](https://lucide.dev) | ISC |
| Numbers in `food-table.js` | [FNDDS 2021-2023](https://www.ars.usda.gov/nea/bhnrc/fsrg) of the US Department of Agriculture | public domain |
| Twenty questions in `mirror.js` | the [Mini-IPIP](https://ipip.ori.org) | public domain |
| Focus scenes | see `site/focus/CREDITS.md` | see there |

A copy of the Apache licence is at <https://www.apache.org/licenses/LICENSE-2.0>.
