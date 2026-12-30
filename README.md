# TelemetryLab
**Local-first serial telemetry for embedded systems learners.**

TelemetryLab is a new, early-stage open-source browser dashboard intended for ESP32, Arduino and other serial-enabled microcontrollers. It helps students inspect numerical firmware output without building a custom dashboard for every experiment.

## Features
- Live USB serial in a supported desktop Chromium browser.
- Independent time-series plots, latest value, minimum, maximum and mean.
- JSON Lines, Arduino-style key:value frames and scalar numbers.
- Accepts saved text logs and its own CSV exports; exports current 600-sample window.
- Deterministic simulated data, clearly labeled, for hardware-free learning.
- No external web libraries, account, network API, or telemetry collection.

## Run locally
1. Clone this repository or download its ZIP.
2. Run `python3 -m http.server 8000` in the project directory (on Windows, `py -m http.server 8000`).
3. Open **http://localhost:8000** in a desktop Chrome or Edge browser. Demo starts automatically.
4. If using ESP32, open `examples/esp32_demo/esp32_demo.ino` in Arduino IDE, choose your correct board/port and upload. For ESP32-S3 native USB boards, enable USB CDC on Boot where required by the board configuration.
5. Close any existing Serial Monitor. Select 115200 baud, click **Connect USB**, and choose the correct port.

USB access uses Web Serial, which requires a secure context (HTTPS or localhost) and compatible browser/device. Demo and replay are available without Web Serial. See [Chrome Web Serial guide](https://developer.chrome.com/docs/capabilities/serial).

## Frame format
Send one newline-terminated record per measurement, as UTF-8.
```
{"temperature":24.3,"voltage":3.31}
temperature:24.3 voltage:3.31
3.31
```
Only finite numeric fields are plotted; up to 16 channels per frame, with names starting with a letter and containing at most 32 letters, digits or underscores. Malformed lines are counted and skipped. Timestamp is local arrival time; device `ms` is not plotted. CSV export is a rolling window, not a full-flight recorder. CSV re-import preserves the original exported timestamps. The dashboard retains up to 24 distinct channels per capture.

## Test
`node --test tests/core.test.mjs` with Node 20+ runs the parser, serial chunking, safe rejection, bounded history and channel count, statistics, simulation, CSV and capture import tests. The included ESP32 sketch generates synthetic values; live hardware testing is still needed. This release is deliberately labeled early-stage; no adoption or production-readiness claims are made.

## Roadmap
- Validate with ESP32, ESP32-S3 and Arduino USB hardware.
- Add selectable sample count and time-based replay controls.
- Add per-channel units and optional calibration.
- Add a raw capture mode and documented accessibility tests.

Issues and real-world test reports are welcome. See CONTRIBUTING.md.

## License
MIT. The browser application does not transmit serial data to external servers. No safety-critical or medical use; confirm measurements with appropriate instruments.
