import { ChatMessage, StudentProfile } from '../types';

export interface LLMChatParams {
  history: ChatMessage[];
  latestUserMessage: string;
  knownProfile: Partial<StudentProfile>;
  agentName: string; // "Edu" — passed in, never hardcoded downstream
}

export interface LLMChatResult {
  reply: string;
  extractedFields: Partial<StudentProfile>;
  suggestedEscalation: boolean;
}

// Every AI backend (mock, Emergent Universal LLM, or the Llama 3.1 + RAG
// pipeline described in the technical docs) implements this one interface.
// The UI and EduAgent never talk to a vendor SDK directly.
export interface LLMProvider {
  chat(params: LLMChatParams): Promise<LLMChatResult>;
}

// ─── Shared extraction helpers (used by MockLLMProvider today, and useful
// as a fallback/validator even once a real LLM is wired in) ───

const COUNTRY_KEYWORDS: Record<string, string> = {
  us: 'United States',
  usa: 'United States',
  'united states': 'United States',
  america: 'United States',
  uk: 'United Kingdom',
  britain: 'United Kingdom',
  'united kingdom': 'United Kingdom',
  canada: 'Canada',
  australia: 'Australia',
  germany: 'Germany',
  ireland: 'Ireland',
  'new zealand': 'New Zealand',
  singapore: 'Singapore',
  france: 'France',
};

export function extractCountries(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const [needle, canonical] of Object.entries(COUNTRY_KEYWORDS)) {
    if (lower.includes(needle)) found.add(canonical);
  }
  return Array.from(found);
}

export function extractNumber(text: string, near: RegExp): number | undefined {
  const match = text.match(near);
  if (!match) return undefined;
  const num = parseFloat(match[1]);
  return Number.isNaN(num) ? undefined : num;
}

export function extractEnglishTest(
  text: string
): StudentProfile['englishTest'] | undefined {
  const lower = text.toLowerCase();
  if (/\bielts\b/.test(lower)) return 'IELTS';
  if (/\btoefl\b/.test(lower)) return 'TOEFL';
  if (/\bpte\b/.test(lower)) return 'PTE';
  if (/duolingo/.test(lower)) return 'Duolingo';
  if (/not yet|haven'?t taken|no test|none/.test(lower)) return 'None';
  return undefined;
}

export function extractCurrency(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/\$|usd|dollars?/.test(lower)) return 'USD';
  if (/₹|inr|rupees?|lakh/.test(lower)) return 'INR';
  if (/£|gbp|pounds?/.test(lower)) return 'GBP';
  if (/€|eur|euros?/.test(lower)) return 'EUR';
  return undefined;
}
