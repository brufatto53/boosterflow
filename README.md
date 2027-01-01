# BoosterFlow

**Windows 10 & 11 System Diagnostics, Reproducible Benchmarking & Verified Optimization Utility**

<p>
  <img src="https://img.shields.io/badge/Electron-34-0F172A?style=flat-square&logo=electron&logoColor=38BDF8" alt="Electron" />
  <img src="https://img.shields.io/badge/React-18-0F172A?style=flat-square&logo=react&logoColor=38BDF8" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-0F172A?style=flat-square&logo=typescript&logoColor=38BDF8" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-0F172A?style=flat-square&logo=vite&logoColor=38BDF8" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-3-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Express-5-0F172A?style=flat-square&logo=express&logoColor=38BDF8" alt="Express" />
</p>

---

## Overview

**BoosterFlow** is a native Windows desktop application built with modular architecture for deep hardware/OS diagnostics, reproducible before-and-after benchmarking, and verifiable system optimizations. Every applied change is re-queried against the Windows Registry, services, or power plans before being marked complete, and all interventions are backed by native restore points and local snapshots for one-click rollback.

---

## Core Engineering Principles

1. **Atomic OS-Level Verification**: No optimization is marked as applied without re-reading the target Windows Registry key, service state, or power plan to confirm it is active.
2. **Reproducible Before/After Benchmarking**: Measures CPU execution latency, RAM pressure, active process load, and disk space before and after changes.
3. **Safety & Full Reversibility**: Creates native Windows Restore Points (`Checkpoint-Computer`) and saves detailed per-key snapshots in `%APPDATA%\BoosterFlow\snapshots\` for deterministic individual or full rollback.
4. **OS Security Preservation**: Core Windows security features (Windows Defender, Core Isolation / Memory Integrity, Secure Boot) are never disabled or weakened.
5. **Licensing & Trial Lifecycle**: Includes SHA-256 hardware fingerprinting (`BFLOW-XXXX-XXXX-XXXX-XXXX`), AES-256 encrypted trial state, and HMAC-SHA256 license key validation.

---

## Key Modules

- **Deep Diagnostics (`diagnosis/`)**: Hardware inventory (CPU, RAM, GPU, NVMe/SSD, Motherboard, BIOS/UEFI), startup/process analysis, security posture checks, gaming configuration inspection (HAGS, Game Mode, GameDVR), and a transparent Health Score (0–100).
- **Benchmark Engine (`benchmark/`)**: Multi-threaded CPU computation test, timer resolution check, and comparative before/after metrics.
- **Verified Optimizer (`optimization/`)**: Modular tuners for power plans, telemetry services (`DiagTrack`), multimedia/gaming responsiveness, TCP network settings, selective storage cleanup, working-set memory analysis, and startup management.
- **Restoration & Audit (`restoration/`, `logging/`)**: Snapshot manager, Windows Restore Points, rollback engine, and structured audit logs in `%APPDATA%\BoosterFlow\logs\`.
- **Real-Time Telemetry (`monitoring/`)**: Live CPU, RAM, and top-process monitoring inside a Fluent Dark desktop UI.

---

## Screenshots & Demo

> Add application screenshots to `docs/screenshots/` and reference them below to showcase the interface:
> - `docs/screenshots/dashboard.png` — Main Dashboard & Health Score Gauge
> - `docs/screenshots/diagnosis.png` — Deep Hardware & OS Diagnostics
> - `docs/screenshots/benchmark.png` — Before & After Benchmark Comparison

---

## Architecture

```text
boosterflow/
├── electron/
│   ├── main.ts                 # Electron main process & lifecycle
│   ├── preload.ts              # Typed ContextBridge IPC layer
│   ├── core/                   # Safe PowerShell executor (UTF-8/Base64) & domain types
│   └── modules/
│       ├── diagnosis/          # Hardware, performance, security, gaming scanners & engine
│       ├── benchmark/          # Reproducible CPU & latency benchmark engine
│       ├── optimization/       # Atomic optimizer engine & category tuners
│       ├── restoration/        # Snapshots, Windows Restore Points & rollback engine
│       ├── licensing/          # Hardware fingerprint, trial manager & key validator
│       ├── monitoring/         # Real-time CPU, RAM & process telemetry
│       ├── updates/            # Version & integrity verification
│       └── logging/            # Local audit logging
├── server/                     # Express backend service
├── src/                        # Fluent Dark UI (React 18 + Tailwind CSS)
│   ├── components/             # Header, Sidebar, HealthGauge SVG
│   └── views/                  # Dashboard, Diagnosis, Optimizer, Benchmark, Monitor, Restoration, Settings
└── package.json
```

---

## Installation & Execution

### Prerequisites
- **Windows 10 or Windows 11 (64-bit)**
- **Node.js** 20+
- **Administrator privileges** (required for OS diagnostics, registry verification, and Windows Restore Points)

### 1. Clone and Install Dependencies
```bash
git clone https://github.com/brufatto53/boosterflow.git
cd boosterflow
npm install
```

### 2. Development Mode
Run the Vite frontend and build the Electron/server bundles:
```bash
npm run dev
```
To compile all targets (React, Electron, and Express server) and launch the desktop app:
```bash
npm run build
npm start
```

### 3. Build Windows Installer & Portable Executable
```bash
npm run dist
```
Generated artifacts in `dist-installer/`:
- `BoosterFlow-Setup.exe` — NSIS Windows Installer (Start Menu, Desktop shortcut, Uninstaller)
- `BoosterFlow-Portable.exe` — Portable standalone executable

---

## Testing

After running `npm run build`, execute the verification scripts:
```bash
npm run test:diag
npm run test:e2e
npm run test:suite
```

---

## Author

Developed by **[Yuri Vargas](https://github.com/brufatto53)**.
