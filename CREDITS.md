# What Daylog is built with

Daylog's own code is in this repository. These parts were made by others:

| Part | From | Licence |
|---|---|---|
| `speech-engine.wasm`, `speech-engine-relaxed.wasm`, the language files of "Write down what I say" (fetched from the daylog-models page) and the files that find line breaks and tell languages apart | [TinyASR](https://github.com/dkaraush/tinyasr) by the Telegram team, built from commit `c2e03f26`; language files from [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) at revision `0b8ad96c`, unchanged, cut into pieces | Apache 2.0 |
| The speech those language files learned from | mainly [YODAS v3](https://huggingface.co/datasets/espnet/yodas3) and other public sets named by TinyASR | CC BY 3.0 and others |
| The file that finds where somebody speaks | [Silero VAD](https://github.com/snakers4/silero-vad) | MIT |
| Focus scenes | see `site/focus/CREDITS.md` | see there |

A copy of the Apache licence is at <https://www.apache.org/licenses/LICENSE-2.0>.
