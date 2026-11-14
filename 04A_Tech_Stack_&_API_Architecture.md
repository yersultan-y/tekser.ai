---

#### 2. Скопируйте и вставьте в **`04A_Tech_Stack_&_API_Architecture.md`**:

```markdown
# 04A — tekser ai Technical Stack & API Architecture

## 1. Production Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router) + React 19 | Single full-stack deployment on Vercel with server-only API routes and zero-config bundling. |
| **Language** | TypeScript (`strict: true`) | Compile-time guarantees across domain models, financial math, and API schemas. |
| **Design System** | Tailwind CSS v4 + tekser ai Design Code (AY Company) | Light-first UI (`#111014` Ink, `#6E56FF` Violet-500, `Plus Jakarta Sans`, `.fold` signature motif, WCAG AA contrast). |
| **Charts** | Recharts 2 | Responsive 60fps stacked waterfall comparison between baseline contract and counter-offer. |
| **AI Extraction** | `@google/genai` (`gemini-3.8-flash` / `gemini-4-hydrogen` + `gemini-decision-1`) | Strict `responseSchema` structured JSON extraction + concurrent vertical triage. Zero LLM math. |
| **Validation** | Zod | Runtime input & LLM output validation before touching deterministic finance functions. |
| **Persistence** | Browser `localStorage` + Base64URL `?deal=` Query State | Zero-login friction with durable Active Deal Ledger & shareable URL links. |
| **Testing** | Vitest | Sub-second unit test verification of all financial invariants, state statutes, and edge cases. |

---

## 2. API Contract: `POST /api/analyze`

### Request Body (`AnalyzeRequestSchema`)
```json
{
  "rawText": "STATEMENT OF WORK ... Net-60 ... unlimited revisions ...",
  "stateOverride": "TX",
  "capitalCostAPR": 0.2236,
  "include1099TaxDrag": false
}