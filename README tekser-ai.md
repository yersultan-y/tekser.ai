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

Tekser.ai is a b2c financial risk shield and counteroffer simulator for u.s. Working adults and it specialists aged 25–45. Every year independent contractors, tech workers, and urban renters enter contracts that conceal thousands of dollars from them – in Net-60 payment floats, uncapable revisions, unpro-rated signing bonus claw backs, void non-compete clauses, mandatory apartment junk fees etc. The tekser.ai platform converts fine print into precise, measurable dollars within 60 seconds as follows:
1. Hides price related contract traps via 100% deterministically written TypeScript financial calculations (engine.ts).
2. Simulates fair counteroffers in 60 fps (<1 ms client recomputation, $0.00 incremental cost per slider movement);
3. Generates ready-to-send negotiation scripts, protective clause red lines and post signature scope change orders/late fee demands.

---

## 1. 45 second jury evaluation walk through (no login required)

The Judges will be able to test the entire end-to-end production process for the application in an Incognito browser session without having to create a user account, link a banking institution or use pre-calculated output values:

### landing page & choreographed intro ( / -- 0 s to 10 s):
- take note of how the brand introduction ("check. Counter. Get paid.") takes place over a period of three point two seconds. Following this is the fully-bleed marquee and Hero preview with interactive components.

### upload or 1-click preset (#upload -- 10 s to 20 s):
- move down to the **upload contract** area and choose a specialist type, technology stack, and a US state level of seniority (junior, middle, or senior) -- or click **`load sample bad offer`** / drag/drop any pdf, docx, txt, or md agreement -- then click **`check! →`** in lower right-hand corner.

### dedicated visual analytics workspace (/analyze -- 20 s to 35 s):
- view the **visual money story**, the **4 Headline kpi cards** (deal health score *38/100* → *88/100*, Headline vs. True Net Value, effective hourly Rate collapse *85.00/hour*→*41.72/hour*, and the "Template Locked" Markup Shield *$11,659.28*) and the **Recharts stacked waterfall**.
- use the **60fps what-if Counter-Offer Sliders** (or click **`get a fair counter-offer →`**) and view **+$2,493.80 in recovered money** instantly reflected throughout all charts and negotiation emails.
- click the **US state** dropdown menu (**CA ↔ TX ↔ NY ↔ fl**) on the **145,000**TechJobOfferor**2,950/mo** Lease to see **2026 statutory alerts** fire off immediately (**cal. Bus. & prof. Code § 16600**: voiding non-compete clauses in california; **cal. Civ. Code § 1950.5**: flagging illegal excess security deposits in amounts exceeding **ab 12**: *$2,950*)

### post sign retention ledger & b2c checkout (#deals & #Pricing -- 35 s to 45 s):
- on the **active deal ledger**, click **`+ Log client revision`** twice (3/2 over cap) to activate the one-click **+$510 scope change order invoice generator**.
- in **Pricing (#Pricing)**, click any plan ($24/mo, $199/yr, $49 one time) to test the interactive checkout modal accepting **Visa/Mastercard, Apple Pay, google pay, stripe/paypal and Kaspi QR**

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