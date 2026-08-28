# EduTrust — AI-Powered Study Abroad Admission Platform

Production-ready foundation for the EduTrust mobile application and its supporting mock backend.

This repository contains **two runnable projects**:

```
edutrust-platform/
├── mobile/    Expo React Native app (TypeScript) — the student-facing app
├── backend/   FastAPI mock backend — stand-in for the real EduTrust backend
└── docs/      Technical documentation (architecture, API, DB schema, AI/OCR workflow, roadmap)
```

## Quick Start

### 1. Run the mock backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API will be live at `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`).

### 2. Run the mobile app

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with **Expo Go** (iOS/Android), or press `i` / `a` for a simulator.

By default the app points at `http://localhost:8000`. Update `mobile/src/api/client.ts` (or the `EXPO_PUBLIC_API_URL` env var) to point at a real host when testing on a physical device, or at the production EduTrust backend when it's ready.

## Design system

The mobile app has a full premium design system in `mobile/src/theme/` (colors, typography, spacing, shadows, gradients) and a matching component library in `mobile/src/components/` — `AICard`, `JourneyTracker`, `CircularProgress`, `UniversityCard`, `CountryCard`, `NextStepCard`, `DeadlineCard`, `QuickActionGrid`, `CelebrationBanner`, `StatusPill`, `Chip`, `SkeletonLoader`, and more. Every screen is built from these, so changing a color or radius in `theme/` propagates everywhere. See `mobile/src/screens/Universities/UniversityDetailScreen.tsx` for the newest screen (hero, tabbed detail view, sticky CTA), added alongside this pass.

## What's inside

- **Authentication** — Email + password, JWT access/refresh tokens (mock backend issues real signed-looking JWTs; swap for your real auth service later).
- **Edu — the AI Counselor** — A conversational onboarding + chat agent that progressively collects the student profile (name, academics, CGPA, graduation year, backlogs, IELTS/TOEFL, budget, preferred countries, intake, work experience, etc.), remembers context across the conversation, and is built behind an `LLMProvider` interface so it can be pointed at the Emergent Universal LLM (or Llama 3.1 / RAG pipeline from the technical docs) with no UI changes.
- **Dashboard** — pipeline snapshot: profile completeness, documents, shortlists, applications, notifications.
- **Profile management** — view/edit the structured student profile that Edu builds up.
- **Document upload + OCR abstraction** — pick/upload a document; an `OCRProvider` interface mocks extraction today and can be swapped for a real OCR/vision service later.
- **University recommendations + shortlisting** — rule-based matching today (budget, country, course, CGPA/IELTS), designed to be replaced by the "AI Recommendation Engine v2" from the roadmap.
- **SOP generator** — drafts a Statement of Purpose from the profile, mock "plagiarism/similarity" score gate, versioned edits.
- **Application tracking** — per-university application records with status timeline.
- **Notifications** — in-app feed (mirrors the email/reminder notification model from the docs).
- **Settings** — profile, notification preferences, logout, danger zone.

## Design principle: build for extension, not replacement

Every external/AI/OCR/backend dependency sits behind a small TypeScript interface with exactly one mock implementation today:

| Interface | Mock implementation | Swap in later |
|---|---|---|
| `LLMProvider` (`src/ai`) | `MockLLMProvider` | `EmergentLLMProvider`, or the Llama 3.1 + RAG pipeline from the tech docs |
| `OCRProvider` (`src/services/ocrService.ts`) | `MockOCRProvider` | Real OCR/vision API |
| `ApiClient` (`src/api/client.ts`) | calls the FastAPI mock backend | real EduTrust FastAPI services |

This means every module described in `docs/` (Visa tracking, Education Loan, Parent Portal, WhatsApp Integration, Scholarship Finder, Voice AI, CRM, etc.) can be added as a new screen + endpoint pair without refactoring the app shell, navigation, theme, or auth.

See `docs/Technical_Documentation_v2.md` (and the accompanying `.docx`) for full architecture, data model, API contracts, the AI/OCR workflow, and the prioritized roadmap of remaining enterprise features.
