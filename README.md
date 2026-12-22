# Tekser.ai

> **Status: Archived Hackathon Prototype** — Built for Business Cup 2.0 (Zimran × AIESEC, Nov. 2026). No active development is planned.

**Live Demo:** [tekserai-nine.vercel.app](https://tekserai-nine.vercel.app/)

## Overview

Tekser.ai is a zero-login contract review and counter-offer prototype designed to flag financial risks, hidden fees, and contract leakage using deterministic parsing rules paired with Gemini structured extraction.

## Stack

- **Framework:** Next.js + TypeScript
- **Extraction:** Gemini structured output parser
- **Testing:** Vitest (`tests/`)

## Local Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Run tests with:

```bash
npm test
```

See `04A_Tech_Stack_&_API_Architecture.md` for the original hackathon architecture notes.
