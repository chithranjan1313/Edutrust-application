import { ChatMessage, StudentProfile } from '../types';
import { FieldSpec, nextMissingField, profileCompleteness } from './profileFields';

// Small, swappable phrasing "voice" for Edu. Keeping this separate from
// profileFields.ts means tone can be reskinned per-brand without touching
// extraction logic, and a real LLM can eventually replace this whole file's
// job of picking a phrasing while still respecting the same profile-driven
// question order.

function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length];
}

function greetingFor(agentName: string): string {
  return `Hi! I'm ${agentName}, your AI study-abroad counselor. I'll ask a few questions to build your profile — answer in your own words, at your own pace.`;
}

function acknowledgement(field: FieldSpec, value: unknown, name?: string): string {
  const namePart = name ? `${name}, ` : '';
  const templates: Record<string, string[]> = {
    fullName: [`Nice to meet you, ${value}!`],
    highestQualification: [`Got it — ${value}. Thanks, ${namePart}that helps.`],
    cgpa: [`Noted — ${value}. That's useful context.`],
    graduationYear: [`Great, ${value} noted.`],
    activeBacklogs: [
      Number(value) === 0
        ? 'Good to know you have a clean record — no backlogs.'
        : `Thanks — I've noted ${value} active backlog(s); some universities factor this in, so we'll keep it in mind.`,
    ],
    englishTest: [`Understood — ${value}.`],
    englishScore: [`Nice, a score of ${value} is noted.`],
    workExperienceYears: [`Noted — ${value} year(s) of work experience.`],
    preferredCountries: [`${Array.isArray(value) ? value.join(', ') : value} — great choice(s).`],
    preferredCourses: [`${Array.isArray(value) ? value.join(', ') : value} sounds like a strong direction.`],
    preferredIntake: [`Noted, targeting ${value}.`],
    budgetMin: [`Thanks for sharing your budget range.`],
    budgetMax: [`Perfect, that gives me a clear budget range to work with.`],
  };
  const options = templates[field.key as string] ?? [`Got it, thanks.`];
  return pick(options, value ? String(value).length : 0);
}

export interface EngineOutput {
  reply: string;
  isComplete: boolean;
  completeness: number;
  nextField: FieldSpec | null;
}

export function buildReply(params: {
  agentName: string;
  history: ChatMessage[];
  profile: Partial<StudentProfile>;
  justExtracted: Partial<StudentProfile>;
}): EngineOutput {
  const { agentName, history, profile, justExtracted } = params;
  const isFirstTurn = history.filter((m) => m.role === 'user').length === 0;
  const merged = { ...profile, ...justExtracted };
  const completeness = profileCompleteness(merged);
  const next = nextMissingField(merged);

  const parts: string[] = [];

  if (isFirstTurn) {
    parts.push(greetingFor(agentName));
  } else {
    // Acknowledge whatever we just learned, if anything.
    const extractedKeys = Object.keys(justExtracted) as (keyof StudentProfile)[];
    if (extractedKeys.length > 0) {
      for (const key of extractedKeys) {
        const spec = { key, label: key as string } as FieldSpec;
        parts.push(acknowledgement(spec, justExtracted[key], merged.fullName));
      }
    } else {
      parts.push("Thanks for sharing that — I've noted it.");
    }
  }

  if (next) {
    parts.push(pick(next.askPrompts, history.length));
  } else if (!isFirstTurn) {
    parts.push(
      "That's everything I need for a strong first profile! I can now generate university recommendations, or you can ask me anything about the process — visas, SOPs, budgeting, you name it."
    );
  }

  return {
    reply: parts.join(' '),
    isComplete: next === null,
    completeness,
    nextField: next,
  };
}

// Very lightweight escalation heuristic: repeated confusion, explicit
// request for a human, or the student stalling on the same question 3+
// times. Real implementation would route this through the Human Counselor
// Escalation stage of the AI Pipeline described in the tech docs.
export function shouldEscalate(history: ChatMessage[], latestUserMessage: string): boolean {
  const lower = latestUserMessage.toLowerCase();
  if (/\b(human|real person|counselor|counsellor|agent|talk to someone)\b/.test(lower)) {
    return true;
  }
  const recentUserTurns = history.filter((m) => m.role === 'user').slice(-3);
  if (recentUserTurns.length === 3) {
    const allShort = recentUserTurns.every((m) => m.content.trim().length < 4);
    if (allShort) return true;
  }
  return false;
}
