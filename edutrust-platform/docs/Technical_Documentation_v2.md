# EduTrust — Technical Documentation v2.0
### AI-Powered Study Abroad Admission Management System — Mobile-First Architecture

---

## 1. Introduction

### 1.1 Purpose of this document

This document supersedes the WhatsApp-first revision of the EduTrust Technical Documentation (v1.x). It describes the **mobile-first foundation** now in this repository: a fully runnable Expo React Native application, a mock FastAPI backend, and the architecture needed to grow this into the full enterprise platform described in the roadmap (§8).

Two things prompted this revision:

1. **The AI counselor previously showed a fixed name ("Ananya") regardless of context**, and did not reliably collect core admission-planning fields (budget, graduation year, active backlogs) from the student. This is fixed in v2.0 — see §5.
2. The project needed a concrete, running codebase rather than specification-only documentation, so that every module described here maps to real, testable code.

### 1.2 Scope of this phase

- A production-shaped Expo/React Native mobile app (TypeScript), covering onboarding, dashboard, profile, documents, university recommendations, SOP generation, application tracking, notifications, and settings.
- **Edu**, an AI counselor with a dynamic (non-scripted) conversation engine that progressively collects the student profile and remembers context across the conversation.
- A FastAPI mock backend implementing every endpoint the app calls, backed by an in-memory store, structured so it is a drop-in placeholder for the real EduTrust backend.
- Abstraction interfaces (`LLMProvider`, `OCRProvider`, API client) so the AI model, OCR engine, and backend can each be swapped independently without touching UI code.
- This document: architecture, data model, API contracts, the AI conversation workflow, the OCR workflow, and the prioritized roadmap of remaining enterprise features (from the "Major Features Still Missing" backlog).

### 1.3 Reference documents

- EduTrust — Technical Documentation (v1.0, WhatsApp-first revision) — prior deliverable, retained for the Messaging Hub / WhatsApp integration design.
- "Major Features Still Missing" — enterprise feature backlog, now folded into §8 (Roadmap).

---

## 2. What changed from v1.0, and why

| Issue in the prior build | Root cause | Fix in v2.0 |
|---|---|---|
| AI counselor always identified itself as "Ananya" | The agent's display name was hardcoded in the chat UI/prompt rather than derived from configuration | Agent name is a single named constant (`AGENT_NAME = "Edu"` in `src/ai/index.ts`) injected into every prompt/reply. Renaming the agent is a one-line change; nothing else hardcodes a name. |
| App did not reliably ask for budget, graduation year, or active backlogs | The prior conversational flow used a rigid, partially-scripted question list that could be skipped or exited without validation | A single source of truth, `FIELD_SPECS` (`src/ai/profileFields.ts`), enumerates every required field — including `budgetMin`/`budgetMax`, `graduationYear`, and `activeBacklogs` — and `nextMissingField()` is consulted on **every** conversational turn, so the question reappears (rephrased, not repeated verbatim) until answered. Profile completeness is visible to the student as a progress bar. |
| Input collection was not dynamic | Questions were fixed strings tied to fixed steps | `conversationEngine.ts` picks the next missing field and phrasing at runtime based on what's already known — it does not follow a fixed script, and skips fields the student has already answered in free text (e.g. volunteering budget before being asked). |
| No clear extension path to a real LLM/backend | AI logic was entangled with UI | Introduced the `LLMProvider` interface with a `MockLLMProvider` (default, offline) and an `EmergentLLMProvider` stub (real integration point). Same pattern applied to OCR (`OCRProvider`) and the backend (`ApiClient` against a versionless REST contract). |

---

## 3. System Architecture

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│   Expo React Native App     │  HTTPS │      FastAPI Backend          │
│                              │◄──────►│  (mock today → real later)    │
│  Screens ── Context ── API   │        │  Routers ── Store ── Models   │
│  client (src/api/client.ts) │        │  (in-memory → PostgreSQL)      │
└──────────────┬───────────────┘        └───────────────┬───────────────┘
               │                                          │
        ┌──────▼───────┐                          ┌───────▼────────┐
        │  LLMProvider  │                          │  Future: pgvector│
        │  (Edu's brain)│                          │  RAG, Llama 3.1  │
        │ Mock → Emergent│                          │  Human escalation│
        └──────┬────────┘                          └─────────────────┘
               │
        ┌──────▼───────┐
        │  OCRProvider  │
        │ Mock → real OCR│
        └───────────────┘
```

### 3.1 Mobile app layers

| Layer | Location | Responsibility |
|---|---|---|
| Screens | `src/screens/**` | One screen per feature module; no business logic beyond composing hooks + components |
| Context | `src/context/**` | `AuthContext`, `ProfileContext`, `ChatContext`, `NotificationContext` — app-wide state, each backed by the API layer |
| AI | `src/ai/**` | `LLMProvider` interface, `MockLLMProvider`, `EmergentLLMProvider`, `EduAgent` orchestrator, `profileFields.ts`, `conversationEngine.ts` |
| Services | `src/services/**` | `OCRProvider` abstraction, `storage.ts` (typed AsyncStorage wrapper) |
| API | `src/api/**` | Axios client with bearer-token interceptor + one module per resource (`auth`, `profile`, `documents`, `universities`, `sop`, `applications`, `notifications`, `ai`) |
| Navigation | `src/navigation/**` | `RootNavigator` (auth/onboarding/main gate) → `MainNavigator` (bottom tabs) → per-tab stacks |
| Theme/components | `src/theme/**`, `src/components/**` | Design tokens and a reusable component set (`Button`, `Input`, `Card`, `ChatBubble`, `ProgressBar`, `Badge`, …) |

### 3.2 Backend layers (mock, `backend/`)

| Layer | Location | Responsibility |
|---|---|---|
| Routers | `app/routers/*.py` | One router per resource, mirroring the mobile API modules 1:1 |
| Services | `app/services/ai_engine.py` | Python mirror of the mobile `MockLLMProvider` extraction logic, used when the AI runs server-side |
| Store | `app/store.py` | `InMemoryStore` — every method maps to a future real repository call (PostgreSQL + pgvector) |
| Security | `app/security.py` | Salted PBKDF2 password hashing + self-contained HS256 JWT (no native crypto dependency, so it installs anywhere); swap for `passlib`/`python-jose` + a managed secret store in production |
| Models | `app/models/schemas.py` | Pydantic schemas shared by every router |

### 3.3 Target production architecture (unchanged from v1.0 intent)

FastAPI services, PostgreSQL with pgvector for retrieval, Redis for caching/session state, and object storage for documents remain the target production backend. The AI Pipeline remains: **Conversation Manager → Persona Engine → FAQ Engine → Rule Engine → RAG (pgvector) → LLM (Llama 3.1 8B) → Human Counselor Escalation.** The `LLMProvider` interface is where this pipeline plugs in — `EmergentLLMProvider` (or a `Llama31RagProvider`) implements the same `chat()` contract the mock does today.

---

## 4. Data Model

Mirrors `mobile/src/types/index.ts` and `backend/app/models/schemas.py` (kept in sync manually today; a shared codegen step — e.g. OpenAPI → TypeScript — is recommended once the real backend is built).

| Entity | Key fields | Notes |
|---|---|---|
| **User** | id, name, email, role, createdAt | `role` is `candidate` \| `admin`; admin UI is out of scope for this phase |
| **StudentProfile** | userId, fullName, highestQualification, cgpa/cgpaScale, graduationYear, activeBacklogs, englishTest/englishScore, workExperienceYears, preferredCountries[], preferredCourses[], preferredIntake, budgetMin/budgetMax/budgetCurrency, notes | Built up by Edu; also directly editable by the student |
| **ChatMessage** | id, role, content, createdAt, extractedFields | `extractedFields` records what Edu parsed from that turn, for transparency/debugging |
| **StudentDocument** | id, userId, type, fileName, uri, sizeBytes, band (A/B/C/Pending), status, ocrExtractedText, ocrConfidence, uploadedAt | 1 MB hard limit enforced client- and server-side, per the original spec |
| **University** | id, name, country, city, courses[], ranking, tuitionPerYear/currency, minCgpa, minEnglishScore, intakeMonths[], matchScore, matchRationale[] | `matchScore`/`matchRationale` are computed per-student at request time, not stored |
| **ShortlistEntry** | universityId, addedAt, rationale[] | One list per student |
| **SOPDraft** | id, userId, universityId, content, version, similarityScore, status, createdAt | `status`: Draft → Needs Rewrite → Approved → Final; cannot reach Final at ≥15% similarity |
| **Application** | id, userId, universityId, universityName, status, sopId, submittedAt, updatedAt, timeline[] | `status`: Draft → Submitted → Under Review → Offer Issued / Waitlisted / Rejected |
| **AppNotification** | id, userId, type, title, body, read, createdAt | Mirrors the email/reminder notification model from v1.0 |

---

## 5. The AI Counselor ("Edu") — Conversation Workflow

### 5.1 Design goals

1. **No hardcoded persona name.** `AGENT_NAME` is a single constant, passed into every prompt/response.
2. **No fixed script.** The engine asks about whatever's missing from `StudentProfile`, in a sensible default order, but accepts information volunteered out of order (e.g. a student who opens with "I have a budget of $25k and want to study in Canada" gets both fields extracted immediately and is not re-asked).
3. **Context is remembered** for the life of the conversation (and persisted locally per-user across app restarts) and is available to every subsequent turn and to the extraction step.
4. **Escalation to a human** is a first-class outcome, not an afterthought — triggered by explicit request ("talk to a human") or by detecting the student is stuck (repeated very short replies).

### 5.2 Turn-by-turn flow

```
Student sends message
        │
        ▼
EduAgent.runTurn()
        │
        ▼
LLMProvider.chat({ history, latestUserMessage, knownProfile, agentName })
        │
        ├─ extractFields(text, knownProfile)         → Partial<StudentProfile>
        ├─ nextMissingField(mergedProfile)            → which field to ask about next
        ├─ buildReply(...)                             → natural-language reply, ack + next question
        └─ shouldEscalate(history, latestMessage)      → boolean
        │
        ▼
ChatContext: persist message, call profileApi.update(extractedFields),
             set escalation flag if suggested
        │
        ▼
ProfileContext recomputes completeness % → shown as a progress bar in the Chat tab
```

### 5.3 Required vs. optional fields

`profileFields.ts` marks these as **required** (drive the completeness %, and the onboarding gate before the student reaches the main app): `fullName`, `highestQualification`, `cgpa`, `graduationYear`, `activeBacklogs`, `englishTest`, `preferredCountries`, `preferredCourses`, `budgetMin`, `budgetMax`.

Optional, asked after required fields are satisfied: `englishScore`, `workExperienceYears`, `preferredIntake`.

### 5.4 Extraction approach (today vs. tomorrow)

**Today (`MockLLMProvider`):** deterministic, regex/keyword-based extraction — no external API calls, works fully offline, good enough to demo and test the whole app end-to-end. Notable extraction rules: CGPA (`"8.2/10"` or `"8.2 out of 10"`), graduation year (any `20XX`), backlogs (`"N backlogs"` or a bare number when that's the field being asked about), English test name + score, country name matching against a keyword table, and a budget range parser that handles `"$20k to $30k"`, `"20,000-30,000"`, and similar phrasings, gated so a budget number is only inferred when budget is actually being discussed (avoiding false positives from unrelated numbers like a graduation year).

**Tomorrow (`EmergentLLMProvider`):** same `LLMProvider.chat()` contract, but delegates reply generation and field extraction to the Emergent Universal LLM (or the Llama 3.1 8B + RAG pipeline from §3.3). The system prompt contract is documented inline in `EmergentLLMProvider.ts`: speak as `agentName`, collect the fields in `profileFields.ts`, return structured `extracted_fields`, and set `suggested_escalation` per the Human Counselor Escalation stage.

### 5.5 Escalation

`shouldEscalate()` returns true when the student explicitly asks for a human/counselor, or after three consecutive very short replies (a proxy for "stuck"/frustrated). On escalation, the chat surfaces a visible notice and (in the real backend) would create an `AuditLog`-tracked handoff task for a counselor, per the Admin Monitoring Dashboard module in v1.0.

---

## 6. OCR Workflow

Document upload (`DocumentUploadScreen`) enforces the 1 MB limit client-side before ever calling the API, then:

1. Calls `OCRProvider.extract({ uri, fileName, type })` — today, `MockOCRProvider` simulates latency and returns plausible mock fields per document type (e.g. passport number/expiry, transcript CGPA, test score).
2. Calls `documentsApi.upload(...)` to persist the document; the backend independently re-validates the 1 MB limit and assigns a verification **band** (A/B/C) — currently a simplified size-based heuristic standing in for the real rubric from v1.0 §4.14.
3. Band C documents automatically generate a `document_reminder` notification, mirroring the Reminder Engine module from v1.0.

Swapping in a real OCR/vision service means implementing `OCRProvider.extract()` against that service and calling `setOCRProvider(new RealOCRProvider())` once at startup — no screen changes required.

---

## 7. API Reference (mock backend)

Base URL: `http://localhost:8000` (override via `EXPO_PUBLIC_API_URL`). All endpoints except `/auth/register` and `/auth/login` require `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create account, returns user + JWT access/refresh tokens |
| POST | `/auth/login` | Authenticate, returns user + tokens |
| GET | `/auth/me` | Current user |
| GET | `/profile` | Get the student profile |
| PATCH | `/profile` | Partially update the student profile |
| POST | `/ai/chat` | Send one conversational turn to Edu; returns reply, extracted fields, completeness, escalation flag |
| POST | `/ai/generate-sop` | Generate a new SOP draft (mock plagiarism score included) |
| POST | `/ai/summarize-preferences` | AI-generated structured summary of preferences |
| GET | `/documents` | List the student's documents |
| POST | `/documents/upload` | Upload a document (≤1 MB; band/status assigned) |
| GET | `/universities/recommendations` | Scored, ranked university list for this student |
| GET | `/universities/shortlist` | Get the student's shortlist |
| POST | `/universities/shortlist` | Add a university to the shortlist |
| DELETE | `/universities/shortlist/{id}` | Remove from shortlist |
| GET | `/sop` | List SOP drafts |
| PATCH | `/sop/{id}` | Edit an SOP draft |
| GET | `/applications` | List applications |
| POST | `/applications/submit` | Submit an application to a university |
| GET | `/notifications` | List notifications |
| PATCH | `/notifications/{id}/read` | Mark a notification read |

Interactive schema/try-it-out: `http://localhost:8000/docs` (FastAPI auto-generated Swagger UI).

---

## 8. Roadmap — Remaining Enterprise Features

Consolidated from the "Major Features Still Missing" backlog, grouped and prioritized. Each item below can be added as a new screen (or set of screens) + a new backend router + (if AI-driven) a new `LLMProvider`-style capability, without refactoring the app shell, navigation, theme, or auth — that separation is the reason this foundation exists.

### 8.1 High-impact AI features
- **AI Roadmap Planner** — turns the recommendation into a dated task sequence (IELTS → documents → applications → visa → flight)
- **AI Profile Strength Analyzer** — admission-chance estimate with concrete improvement suggestions
- **AI SOP Reviewer** — review an existing SOP (grammar, plagiarism, AI score, university fit), distinct from the current generator
- **AI Visa Assistant** — conversational Q&A over country-specific visa requirements
- **AI Voice Counselor** — voice input/output on top of the existing `LLMProvider`
- **AI Recommendation Engine v2** — replace the current rule-based scorer with a model trained on historical admissions, scholarships, and visa-success data
- **AI Career Predictor** / **AI Financial Planner** — downstream ROI and budgeting tools built on the same profile data

### 8.2 Student-facing modules
- Scholarship Finder, Resume Builder (ATS + LinkedIn/GitHub import), LOR Generator, IELTS Preparation (practice/mock tests), Expense Calculator, Education Loan Marketplace, Accommodation Finder, Flight Booking, Emergency Assistance
- **Visa tracking** and **Education Loan workflow** (both specified in v1.0 §4.12–4.13) — natural next additions to `Application`-style tracking already built
- **Parent Portal** — read-only view over an existing student's profile/documents/fees, gated by a new relationship model

### 8.3 Community & operations
- Student Community + WhatsApp Integration (re-introduces the v1.0 Messaging Hub design), Event Module, Appointment Booking, Counselor Portal, University Portal, Admin Analytics Dashboard, CRM Module, Payment Module (Stripe/Razorpay/UPI)

### 8.4 Platform hardening (prerequisite for production)
- **Security:** biometric login, device/session management, 2FA, encryption at rest for documents, rate limiting — extending `app/security.py`
- **Backend/DevOps:** Docker, CI/CD, automated testing, API gateway, Redis, background job queue, S3/Blob storage, Prometheus/Grafana, Sentry, centralized logging — replacing the in-memory `InMemoryStore` with PostgreSQL is the first step
- **AI/Data platform:** long-term user memory, pgvector/Qdrant embedding store, prompt management, model versioning, analytics/feedback loop, human escalation queue — extending the `LLMProvider` abstraction already in place

### 8.5 Suggested build order

1. Replace `InMemoryStore` with PostgreSQL + Alembic migrations (unblocks everything else)
2. Wire `EmergentLLMProvider` for real AI responses; keep `MockLLMProvider` as an offline/dev fallback
3. Visa tracking + Education Loan workflow (straightforward extensions of the existing `Application` pattern)
4. Scholarship Finder + AI Profile Strength Analyzer (highest student-perceived value per the ⭐ ratings in the original backlog)
5. Counselor/Admin Portal + CRM (unlocks operational use, not just student self-service)
6. WhatsApp Integration + Parent Portal
7. Security hardening + DevOps pipeline before any production rollout

---

## 9. Getting Started

See the root `README.md` for setup instructions. In short: `cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload`, then `cd mobile && npm install && npx expo start`.

Both projects have been verified to install and run in this repository: the mobile app passes a full TypeScript typecheck (`npx tsc --noEmit`) with zero errors, and the backend has been exercised end-to-end with an automated smoke test covering auth, the Edu conversation flow (including the budget/graduation-year/backlog fields), document upload and banding, university recommendations, shortlisting, SOP generation, application submission, and notifications — 28/28 checks passing.
