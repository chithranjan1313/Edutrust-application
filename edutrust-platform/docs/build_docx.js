const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, TableOfContents, PageBreak, AlignmentType,
  LevelFormat, convertInchesToTwip,
} = require("docx");
const fs = require("fs");

const TITLE_COLOR = "0B5FFF";
const HEADER_FILL = "E8F0FF";

function h1(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { before: 400, after: 200 } });
}
function h2(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { before: 300, after: 150 } });
}
function h3(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 100 } });
}
function p(text, opts = {}) {
  return new Paragraph({ children: [new TextRun({ text, ...opts })], spacing: { after: 150 } });
}
function bullet(text) {
  return new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 80 } });
}
function cell(text, opts = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    shading: opts.header ? { type: ShadingType.CLEAR, fill: HEADER_FILL } : undefined,
    children: [new Paragraph({ children: [new TextRun({ text, bold: !!opts.header })] })],
  });
}
function table(headerRow, rows, widths) {
  const totalWidth = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: totalWidth, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ children: headerRow.map((t, i) => cell(t, { header: true, width: widths[i] })) }),
      ...rows.map((r) => new TableRow({ children: r.map((t, i) => cell(t, { width: widths[i] })) })),
    ],
  });
}

const doc = new Document({
  sections: [
    // Cover
    {
      properties: { page: { size: { width: 12240, height: 15840 } } },
      children: [
        new Paragraph({ text: "", spacing: { before: 2000 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "EduTrust", bold: true, size: 64, color: TITLE_COLOR })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 200 },
          children: [new TextRun({ text: "AI-Powered Study Abroad Admission Management System", size: 32 })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 400 },
          children: [new TextRun({ text: "Technical Documentation v2.0", bold: true, size: 28, color: TITLE_COLOR })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 100 },
          children: [new TextRun({ text: "Mobile-First Architecture — Expo React Native + FastAPI", size: 22, italics: true })],
        }),
        new Paragraph({ children: [new PageBreak()] }),

        h1("Table of Contents"),
        new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
        new Paragraph({ children: [new PageBreak()] }),

        // 1. Introduction
        h1("1. Introduction"),
        h2("1.1 Purpose of this document"),
        p("This document supersedes the WhatsApp-first revision of the EduTrust Technical Documentation (v1.x). It describes the mobile-first foundation now in this repository: a fully runnable Expo React Native application, a mock FastAPI backend, and the architecture needed to grow this into the full enterprise platform described in the roadmap (Section 8)."),
        p("Two things prompted this revision:"),
        bullet("The AI counselor previously showed a fixed name (\"Ananya\") regardless of context, and did not reliably collect core admission-planning fields (budget, graduation year, active backlogs) from the student. This is fixed in v2.0 — see Section 5."),
        bullet("The project needed a concrete, running codebase rather than specification-only documentation, so that every module described here maps to real, testable code."),

        h2("1.2 Scope of this phase"),
        bullet("A production-shaped Expo/React Native mobile app (TypeScript), covering onboarding, dashboard, profile, documents, university recommendations, SOP generation, application tracking, notifications, and settings."),
        bullet("Edu, an AI counselor with a dynamic (non-scripted) conversation engine that progressively collects the student profile and remembers context across the conversation."),
        bullet("A FastAPI mock backend implementing every endpoint the app calls, backed by an in-memory store, structured so it is a drop-in placeholder for the real EduTrust backend."),
        bullet("Abstraction interfaces (LLMProvider, OCRProvider, API client) so the AI model, OCR engine, and backend can each be swapped independently without touching UI code."),
        bullet("This document: architecture, data model, API contracts, the AI conversation workflow, the OCR workflow, and the prioritized roadmap of remaining enterprise features."),

        h2("1.3 Reference documents"),
        bullet("EduTrust — Technical Documentation (v1.0, WhatsApp-first revision) — prior deliverable, retained for the Messaging Hub / WhatsApp integration design."),
        bullet("\"Major Features Still Missing\" — enterprise feature backlog, now folded into Section 8 (Roadmap)."),

        // 2. What changed
        h1("2. What Changed From v1.0, and Why"),
        table(
          ["Issue in the prior build", "Root cause", "Fix in v2.0"],
          [
            ["AI counselor always identified itself as \"Ananya\"", "The agent's display name was hardcoded in the chat UI/prompt rather than derived from configuration", "Agent name is a single named constant (AGENT_NAME = \"Edu\") injected into every prompt/reply. Renaming the agent is a one-line change."],
            ["App did not reliably ask for budget, graduation year, or active backlogs", "The prior conversational flow used a rigid, partially-scripted question list that could be skipped or exited without validation", "A single source of truth (FIELD_SPECS) enumerates every required field, and nextMissingField() is consulted on every turn, so the question reappears until answered. Completeness is shown as a progress bar."],
            ["Input collection was not dynamic", "Questions were fixed strings tied to fixed steps", "The conversation engine picks the next missing field and phrasing at runtime based on what's already known, and accepts information volunteered out of order."],
            ["No clear extension path to a real LLM/backend", "AI logic was entangled with UI", "Introduced the LLMProvider interface (Mock + Emergent stub) and the same pattern for OCR and the backend API client."],
          ],
          [3200, 3200, 3200]
        ),

        // 3. Architecture
        h1("3. System Architecture"),
        p("The mobile app talks to a FastAPI backend (mock today, real EduTrust backend later) over HTTPS/REST. Two capabilities sit behind swappable interfaces: the AI conversation engine (LLMProvider) and OCR extraction (OCRProvider)."),
        h2("3.1 Mobile app layers"),
        table(
          ["Layer", "Location", "Responsibility"],
          [
            ["Screens", "src/screens/**", "One screen per feature module; composes hooks + components"],
            ["Context", "src/context/**", "AuthContext, ProfileContext, ChatContext, NotificationContext"],
            ["AI", "src/ai/**", "LLMProvider interface, MockLLMProvider, EmergentLLMProvider, EduAgent, profileFields, conversationEngine"],
            ["Services", "src/services/**", "OCRProvider abstraction, typed AsyncStorage wrapper"],
            ["API", "src/api/**", "Axios client with bearer-token interceptor + one module per resource"],
            ["Navigation", "src/navigation/**", "RootNavigator (auth/onboarding/main gate) to MainNavigator (tabs) to stacks"],
            ["Theme/components", "src/theme, src/components", "Design tokens and a reusable component set"],
          ],
          [2200, 2400, 5000]
        ),
        h2("3.2 Backend layers (mock, backend/)"),
        table(
          ["Layer", "Location", "Responsibility"],
          [
            ["Routers", "app/routers/*.py", "One router per resource, mirroring the mobile API modules 1:1"],
            ["Services", "app/services/ai_engine.py", "Python mirror of the mobile MockLLMProvider extraction logic"],
            ["Store", "app/store.py", "InMemoryStore — every method maps to a future real repository call"],
            ["Security", "app/security.py", "Salted PBKDF2 hashing + self-contained HS256 JWT; swap for passlib/python-jose + managed secrets in production"],
            ["Models", "app/models/schemas.py", "Pydantic schemas shared by every router"],
          ],
          [2200, 2800, 5600]
        ),
        h2("3.3 Target production architecture"),
        p("FastAPI services, PostgreSQL with pgvector for retrieval, Redis for caching/session state, and object storage for documents remain the target production backend. The AI Pipeline remains: Conversation Manager -> Persona Engine -> FAQ Engine -> Rule Engine -> RAG (pgvector) -> LLM (Llama 3.1 8B) -> Human Counselor Escalation. The LLMProvider interface is where this pipeline plugs in."),

        // 4. Data Model
        h1("4. Data Model"),
        p("Mirrors mobile/src/types/index.ts and backend/app/models/schemas.py."),
        table(
          ["Entity", "Key fields", "Notes"],
          [
            ["User", "id, name, email, role, createdAt", "role is candidate or admin"],
            ["StudentProfile", "fullName, highestQualification, cgpa, graduationYear, activeBacklogs, englishTest/Score, workExperienceYears, preferredCountries, preferredCourses, preferredIntake, budgetMin/Max/Currency", "Built up by Edu; also directly editable"],
            ["ChatMessage", "id, role, content, createdAt, extractedFields", "extractedFields records what Edu parsed from that turn"],
            ["StudentDocument", "type, fileName, sizeBytes, band (A/B/C), status, ocrExtractedText, ocrConfidence", "1 MB hard limit, enforced client- and server-side"],
            ["University", "name, country, city, courses, ranking, tuitionPerYear, minCgpa, minEnglishScore, matchScore, matchRationale", "matchScore computed per-student at request time"],
            ["ShortlistEntry", "universityId, addedAt, rationale", "One list per student"],
            ["SOPDraft", "content, version, similarityScore, status", "Cannot reach Final at >= 15% similarity"],
            ["Application", "universityId, status, sopId, timeline", "Draft -> Submitted -> Under Review -> Offer Issued / Waitlisted / Rejected"],
            ["AppNotification", "type, title, body, read, createdAt", "Mirrors the email/reminder model from v1.0"],
          ],
          [2200, 4600, 3200]
        ),

        // 5. AI Counselor
        h1("5. The AI Counselor (\"Edu\") — Conversation Workflow"),
        h2("5.1 Design goals"),
        bullet("No hardcoded persona name — AGENT_NAME is a single constant, passed into every prompt/response."),
        bullet("No fixed script — the engine asks about whatever's missing, in a sensible order, but accepts information volunteered out of order."),
        bullet("Context is remembered for the life of the conversation and persisted locally per-user across app restarts."),
        bullet("Escalation to a human is a first-class outcome — triggered by explicit request or by detecting the student is stuck."),

        h2("5.2 Turn-by-turn flow"),
        p("Student message -> EduAgent.runTurn() -> LLMProvider.chat({ history, latestUserMessage, knownProfile, agentName }) which runs extractFields(), nextMissingField(), buildReply(), and shouldEscalate() -> ChatContext persists the message and calls profileApi.update(extractedFields) -> ProfileContext recomputes completeness %, shown as a progress bar in the Chat tab."),

        h2("5.3 Required vs. optional fields"),
        p("Required (drive completeness % and the onboarding gate): fullName, highestQualification, cgpa, graduationYear, activeBacklogs, englishTest, preferredCountries, preferredCourses, budgetMin, budgetMax.", { bold: false }),
        p("Optional, asked after required fields are satisfied: englishScore, workExperienceYears, preferredIntake."),

        h2("5.4 Extraction approach (today vs. tomorrow)"),
        p("Today (MockLLMProvider): deterministic, regex/keyword-based extraction — no external API calls, fully offline. Handles CGPA (\"8.2/10\" or \"8.2 out of 10\"), graduation year (any 20XX), backlogs, English test name + score, country matching, and a budget range parser (e.g. \"$20k to $30k\") gated so numbers are only interpreted as budget when budget is actually being discussed."),
        p("Tomorrow (EmergentLLMProvider): same LLMProvider.chat() contract, but delegates reply generation and field extraction to the Emergent Universal LLM (or the Llama 3.1 8B + RAG pipeline). The system-prompt contract is documented inline in EmergentLLMProvider.ts."),

        h2("5.5 Escalation"),
        p("shouldEscalate() returns true when the student explicitly asks for a human/counselor, or after three consecutive very short replies. On escalation, the chat surfaces a visible notice and (in the real backend) would create an audit-tracked handoff task for a counselor."),

        // 6. OCR
        h1("6. OCR Workflow"),
        p("Document upload enforces the 1 MB limit client-side before calling the API, then:"),
        bullet("Calls OCRProvider.extract({ uri, fileName, type }) — MockOCRProvider simulates latency and returns plausible mock fields per document type."),
        bullet("Calls documentsApi.upload(...) to persist the document; the backend independently re-validates the 1 MB limit and assigns a verification band (A/B/C)."),
        bullet("Band C documents automatically generate a document_reminder notification, mirroring the Reminder Engine module from v1.0."),
        p("Swapping in a real OCR/vision service means implementing OCRProvider.extract() against that service and calling setOCRProvider(new RealOCRProvider()) once at startup — no screen changes required."),

        // 7. API
        h1("7. API Reference (mock backend)"),
        p("Base URL: http://localhost:8000 (override via EXPO_PUBLIC_API_URL). All endpoints except /auth/register and /auth/login require Authorization: Bearer <accessToken>."),
        table(
          ["Method", "Endpoint", "Description"],
          [
            ["POST", "/auth/register", "Create account, returns user + JWT tokens"],
            ["POST", "/auth/login", "Authenticate, returns user + tokens"],
            ["GET", "/auth/me", "Current user"],
            ["GET / PATCH", "/profile", "Get / partially update the student profile"],
            ["POST", "/ai/chat", "One conversational turn with Edu"],
            ["POST", "/ai/generate-sop", "Generate a new SOP draft"],
            ["POST", "/ai/summarize-preferences", "AI-generated preference summary"],
            ["GET / POST", "/documents", "List / upload documents (<=1 MB)"],
            ["GET", "/universities/recommendations", "Scored, ranked university list"],
            ["GET / POST / DELETE", "/universities/shortlist", "Manage the shortlist"],
            ["GET / PATCH", "/sop", "List / edit SOP drafts"],
            ["GET / POST", "/applications", "List / submit applications"],
            ["GET / PATCH", "/notifications", "List / mark notifications read"],
          ],
          [2200, 3600, 4200]
        ),
        p("Interactive schema/try-it-out: http://localhost:8000/docs (FastAPI auto-generated Swagger UI)."),

        // 8. Roadmap
        h1("8. Roadmap — Remaining Enterprise Features"),
        p("Consolidated from the \"Major Features Still Missing\" backlog. Each item can be added as a new screen + backend router + (if AI-driven) a new LLMProvider-style capability, without refactoring the app shell, navigation, theme, or auth."),

        h2("8.1 High-impact AI features"),
        bullet("AI Roadmap Planner — turns the recommendation into a dated task sequence"),
        bullet("AI Profile Strength Analyzer — admission-chance estimate with improvement suggestions"),
        bullet("AI SOP Reviewer — review an existing SOP (grammar, plagiarism, AI score, fit)"),
        bullet("AI Visa Assistant — conversational Q&A over visa requirements"),
        bullet("AI Voice Counselor — voice input/output on top of the existing LLMProvider"),
        bullet("AI Recommendation Engine v2 — model trained on historical admissions/scholarship/visa data"),
        bullet("AI Career Predictor / AI Financial Planner — downstream ROI and budgeting tools"),

        h2("8.2 Student-facing modules"),
        bullet("Scholarship Finder, Resume Builder, LOR Generator, IELTS Preparation, Expense Calculator, Education Loan Marketplace, Accommodation Finder, Flight Booking, Emergency Assistance"),
        bullet("Visa tracking and Education Loan workflow — natural extensions of the existing Application tracking pattern"),
        bullet("Parent Portal — read-only view over an existing student's data, gated by a new relationship model"),

        h2("8.3 Community & operations"),
        bullet("Student Community + WhatsApp Integration, Event Module, Appointment Booking, Counselor Portal, University Portal, Admin Analytics Dashboard, CRM Module, Payment Module (Stripe/Razorpay/UPI)"),

        h2("8.4 Platform hardening (prerequisite for production)"),
        bullet("Security: biometric login, device/session management, 2FA, encryption at rest, rate limiting"),
        bullet("Backend/DevOps: Docker, CI/CD, automated testing, API gateway, Redis, job queue, object storage, Prometheus/Grafana, Sentry, centralized logging"),
        bullet("AI/Data platform: long-term memory, pgvector/Qdrant embedding store, prompt management, model versioning, analytics/feedback loop, human escalation queue"),

        h2("8.5 Suggested build order"),
        bullet("1. Replace InMemoryStore with PostgreSQL + Alembic migrations"),
        bullet("2. Wire EmergentLLMProvider for real AI responses; keep MockLLMProvider as an offline/dev fallback"),
        bullet("3. Visa tracking + Education Loan workflow"),
        bullet("4. Scholarship Finder + AI Profile Strength Analyzer"),
        bullet("5. Counselor/Admin Portal + CRM"),
        bullet("6. WhatsApp Integration + Parent Portal"),
        bullet("7. Security hardening + DevOps pipeline before production rollout"),

        // 9. Getting started
        h1("9. Getting Started"),
        p("See the root README.md for setup instructions. In short: cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload, then cd mobile && npm install && npx expo start."),
        p("Both projects have been verified: the mobile app passes a full TypeScript typecheck (npx tsc --noEmit) with zero errors, and the backend has been exercised end-to-end with an automated smoke test covering auth, the Edu conversation flow (including the budget, graduation-year, and backlog fields), document upload and banding, university recommendations, shortlisting, SOP generation, application submission, and notifications — 28 out of 28 checks passing."),
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync("EduTrust_Technical_Documentation_v2.docx", buffer);
  console.log("docx written");
});
