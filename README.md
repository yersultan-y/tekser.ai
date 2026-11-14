# tekser ai — Check. Counter. Get paid.

> **Consumer Contract Financial-Risk Shield & 60fps Deal-Terms Simulator**
> Built by **AY Company** for **Business Cup </2.0> · Track 01: MONEY** *(Earning, spending, saving, owing — where does money hurt?)*

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8_Strict-3178C6?logo=typescript&logoColor=white)](./tsconfig.json)
[![Next.js](https://img.shields.io/badge/Next.js-15_App_Router-111014?logo=next.js&logoColor=white)](./next.config.ts)
[![Google Gen AI](https://img.shields.io/badge/AI-@google/genai_(gemini--3.8--flash_%2B_decision--1)-6E56FF)](./src/app/api/analyze/route.ts)
[![Vitest](https://img.shields.io/badge/Vitest-8%2F8_Quant_Invariants_Passing-067647?logo=vitest&logoColor=white)](./tests/engine.test.ts)
[![Zero Login](https://img.shields.io/badge/Auth-Zero--Login_%2F_No_Plaid_Required-067647)](#1-45-second-jury-evaluation-walkthrough-zero-login)

---

## Executive Summary

**tekser ai** (*"tekser"* means *"check"* in Kazakh) is a B2C financial-risk shield and counter-offer simulator for US working adults and IT specialists (ages 25–45).

Every year, independent contractors, tech employees, and urban renters sign contracts whose headline figure hides thousands of dollars in silent structural leakage—from **Net-60 payment float** and **uncapped revisions** to **unprorated signing-bonus clawbacks**, **void non-competes**, and **mandatory apartment junk fees**.

**tekser ai** translates fine print into exact, auditable dollars in under 60 seconds:
1. **Prices hidden contract traps** using 100% deterministic TypeScript financial math (`src/lib/quant/engine.ts`) and verified 2026 US state statutes (`CA`, `TX`, `NY`, `FL`, `IL`, `WA`, `MA`).
2. **Simulates fair counter-offers at 60fps** (`<1ms` client recomputation, `$0.00` marginal AI cost per slider move).
3. **Generates ready-to-send negotiation scripts**, protective clause redlines, and post-signature **Scope Change Order** / **Late-Fee Demand** notices.

---

## 1. 45-Second Jury Evaluation Walkthrough (Zero Login)

Judges can test the entire end-to-end production flow in an Incognito window with **zero sign-up wall, zero bank linking, and zero hardcoded calculation outputs**:

1. **Landing & Choreographed Intro (`/` — `0s to 10s`):**
   - Watch the 3.2-second choreographed brand intro (`Check. Counter. Get paid.`) fly into the top-left header, followed by the full-bleed marquee and interactive Hero preview.
2. **Upload or 1-Click Preset (`#upload` — `10s to 20s`):**
   - Scroll to the **Upload Contract** section: select a Specialist Role, Tech Stack, Seniority Level (`Junior` / `Middle` / `Senior`), and US State—or click **`Load Sample Bad Offer`** / drop any `.pdf`, `.docx`, `.txt`, or `.md` agreement—then click **`Check! →`** in the bottom-right corner.
3. **Dedicated Visual Analytics Workspace (`/analyze` — `20s to 35s`):**
   - Inspect the **3-Step Visual Money Story**, the **4 Headline KPI Cards** (Deal Health Score `38/100 → 88/100`, Headline vs. True Net Value, Effective Hourly Rate Collapse `$85.00/hr → $41.72/hr`, and the "Template Locked" Markup Shield `$11,659.28`), and the **Recharts Stacked Waterfall**.
   - Drag the **60fps What-If Counter-Offer Sliders** (or click **`Get a fair counter-offer →`**) and watch **+$2,493.80 in recovered cash** update instantaneously across all charts and negotiation emails.
   - Switch the US State dropdown (`CA ↔ TX ↔ NY ↔ FL`) on the `$145,000` Tech Job Offer or `$2,950/mo` Lease to see **2026 statutory alerts** fire in real time (`Cal. Bus. & Prof. Code § 16600` voiding non-competes in CA; `Cal. Civ. Code § 1950.5` AB 12 flagging `$2,950` illegal excess security deposits).
4. **Post-Sign Retention Ledger & B2C Checkout (`#deals` & `#pricing` — `35s to 45s`):**
   - In the **Active Deal Ledger**, click **`+ Log client revision`** twice (`3/2 Over cap`) to unlock a 1-click **+$510 Scope Change Order Invoice** generator.
   - In **Pricing (`#pricing`)**, click any plan (`$24/mo`, `$199/yr`, `$49 once`) to test the interactive checkout modal supporting **Visa/Mastercard, Apple Pay, Google Pay, Stripe/PayPal, and Kaspi QR**.

---

## 2. Three High-Frequency US Consumer Verticals (Verified Baseline vs. Counter-Offer)

All figures below are computed dynamically at runtime by `src/lib/quant/engine.ts` and verified in `tests/engine.test.ts`:

| Vertical Scenario | Headline Value | Hidden Baseline Leakage | True Risk-Adjusted Value | With `tekser ai` Counter-Offer | Net Value Recovered |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Freelance 1099 SOW** *(Austin, TX)*<br>`Net-60` · `Unlimited Revisions` · `0% Kill Fee` · `Immediate IP` | **$8,500.00**<br>(`$85.00/hr`) | **-$3,159.28**<br>(`-37.17%`) | **$5,340.72**<br>(`$41.72/hr` worked) | `Net-15` · `2 Revisions` · `25% Kill Fee` · `1.5%/mo Late Fee` · `IP Lock` | **+$2,493.80**<br>*(+21.2 unpaid hrs saved)* |
| **2. W-2 Tech Job Offer** *(San Francisco, CA)*<br>`$15K 24-Mo Gross Clawback` · `12-Mo RSU Cliff` · `2% 401(k)` · `12-Mo Non-Compete` | **$145,000.00**<br>(`$69.71/hr`) | **-$11,624.00** in CA<br>*(or **-$23,224.00** in TX/FL)* | **$133,376.00** in CA<br>*(Non-compete void under § 16600)* | `4% 401(k)` · `6-Mo RSU Cliff` · `12-Mo Prorated Clawback` · `Delete Void NC` | **+$8,774.00** in CA<br>*(**+$20,374.00** in TX/FL)* |
| **3. Residential Apartment Lease** *(Miami, FL / LA, CA)*<br>`$5,900 Deposit (2×)` · `$145/mo Junk Fees` · `60-Day Rollover` | **$35,400.00/yr**<br>(`$2,950.00/mo`) | **-$4,760.67/yr**<br>*(+$2,950 illegal deposit in CA/NY/MA)* | **$3,346.72/mo**<br>*(True monthly housing cost)* | `1-Mo Deposit ($2,950)` · `$25/mo Fees` · `30-Day Notice` · `Move-Out Checklist` | **+$3,127.33/yr**<br>+ **$2,950.00** cash freed |

---

## 3. Two-Layer "Zero-Fake" Engineering Architecture

`tekser ai` enforces a strict architectural boundary between **structured AI extraction** and **deterministic financial mathematics**:

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER (Next.js 15 / React 19)              │
│                                                                            │
│  ┌─────────────────────────┐        ┌───────────────────────────────────┐  │
│  │  Landing Page (/)       │        │  Visual Analytics (/analyze)      │  │
│  │  • 3.2s Splash Intro    │Check!  │  • 3-Step Micro-Diagnostic Bar    │  │
│  │  • Marquee Ticker       │───────►│  • 60fps What-If Sliders (useMemo)│  │
│  │  • File/Text Dropzone   │        │  • Recharts Waterfall & KPI Cards │  │
│  │  • Active Deal Ledger   │        │  • Statutory Alerts & Redlines    │  │
│  └────────────┬────────────┘        └─────────────────┬─────────────────┘  │
│               │ localStorage + ?deal= Base64URL       │ <1ms (0 AI calls)  │
│               ▼                                       ▼                    │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │      LAYER 1: DETERMINISTIC QUANT & STATUTORY ENGINE (Pure TS)       │  │
│  │  src/lib/quant/engine.ts · usStateRules.ts · scriptGenerator.ts      │  │
│  └──────────────────────────────────▲───────────────────────────────────┘  │
└─────────────────────────────────────┼──────────────────────────────────────┘
                                      │ Typed ContractInputParams (JSON)
┌─────────────────────────────────────┼──────────────────────────────────────┐
│                        SERVER API (POST /api/analyze)                      │
│                                                                            │
│  1. Zod Request Validation (20..30,000 chars, state/APR overrides)         │
│  2. Concurrent @google/genai Pipeline (3,500ms Abort/Timeout Guard):       │
│     ├── gemini-decision-1  ──► Fast vertical & unilateral-trap triage      │
│     └── gemini-3.8-flash   ──► Strict CONTRACT_EXTRACTION_SCHEMA JSON      │
│         (or gemini-4-hydrogen)                                             │
│  3. Zod Output Validation + Unit Normalization                             │
│  4. Automatic Zero-Downtime Fallback: parseContractDeterministicFallback() │
│     executes in <10ms if API key is absent, rate-limited, or times out.    │
└────────────────────────────────────────────────────────────────────────────┘