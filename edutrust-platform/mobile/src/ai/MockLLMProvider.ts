import { StudentProfile } from '../types';
import {
  LLMChatParams,
  LLMChatResult,
  LLMProvider,
  extractCountries,
  extractCurrency,
  extractEnglishTest,
  extractNumber,
} from './llmProvider';
import { buildReply, shouldEscalate } from './conversationEngine';
import { nextMissingField } from './profileFields';

// Deterministic, offline stand-in for a real LLM. It extracts whatever it
// can from free-text answers (no fixed multiple-choice, no rigid script),
// tracks what's still missing, and asks for that next — in context, using
// the student's name once known. Swap `EmergentLLMProvider` in via
// `getLLMProvider()` (see index.ts) once real API credentials exist; the
// rest of the app is unaffected.
export class MockLLMProvider implements LLMProvider {
  async chat(params: LLMChatParams): Promise<LLMChatResult> {
    const { history, latestUserMessage, knownProfile, agentName } = params;
    const text = latestUserMessage.trim();

    const extracted = this.extractFields(text, knownProfile);

    const engineOutput = buildReply({
      agentName,
      history,
      profile: knownProfile,
      justExtracted: extracted,
    });

    const escalate = shouldEscalate(history, text);

    // simulate latency of a real model call
    await new Promise((res) => setTimeout(res, 350));

    return {
      reply: escalate
        ? `${engineOutput.reply}\n\nIt sounds like you might want to speak with a human counselor — I've flagged this conversation for one of our team to follow up.`
        : engineOutput.reply,
      extractedFields: extracted,
      suggestedEscalation: escalate,
    };
  }

  private extractFields(
    text: string,
    known: Partial<StudentProfile>
  ): Partial<StudentProfile> {
    const extracted: Partial<StudentProfile> = {};
    const target = nextMissingField(known);
    const lower = text.toLowerCase();

    // Name: only infer on the very first exchange when we're explicitly
    // waiting on it, to avoid false positives later in the conversation.
    if (target?.key === 'fullName' && !known.fullName) {
      const cleaned = text.replace(/^(i'?m|my name is|this is|call me)\s+/i, '').trim();
      if (cleaned.length > 0 && cleaned.length < 60) {
        extracted.fullName = cleaned
          .split(' ')
          .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
          .join(' ');
      }
    }

    if (!known.highestQualification && target?.key === 'highestQualification') {
      if (text.length > 2) extracted.highestQualification = text;
    }

    if (known.cgpa === undefined) {
      const scaleMatch = text.match(/(\d(?:\.\d+)?)\s*(?:\/|\bout of\b)\s*(\d+)/i);
      if (scaleMatch) {
        extracted.cgpa = parseFloat(scaleMatch[1]);
        extracted.cgpaScale = parseFloat(scaleMatch[2]);
      } else if (target?.key === 'cgpa' || /\b(cgpa|gpa)\b/i.test(text)) {
        // Accept a bare number ("9.4"), a number in any position relative to
        // the keyword ("CGPA is 8.2", "8.2 CGPA"), and tolerate autocorrect
        // mangling "of" into "0f" — \b...\b word boundaries mean a digit
        // fused with a letter (like the "0" in "0f") won't match here,
        // since there's no boundary between a digit and an adjacent letter.
        const numbers = text.match(/\b\d+(?:\.\d+)?\b/g);
        if (numbers && numbers.length > 0) {
          extracted.cgpa = parseFloat(numbers[numbers.length - 1]);
        }
      }
    }

    if (known.graduationYear === undefined) {
      const yearMatch = text.match(/\b(20[2-3]\d)\b/);
      if (yearMatch) extracted.graduationYear = parseInt(yearMatch[1], 10);
    }

    if (known.activeBacklogs === undefined) {
      if (/\bno backlogs?\b|\bzero backlogs?\b|\bnone\b/.test(lower) && target?.key === 'activeBacklogs') {
        extracted.activeBacklogs = 0;
      } else {
        const backlogMatch = text.match(/(\d+)\s*backlog/i);
        if (backlogMatch) extracted.activeBacklogs = parseInt(backlogMatch[1], 10);
        else if (target?.key === 'activeBacklogs' && /^\d+$/.test(text.trim())) {
          extracted.activeBacklogs = parseInt(text.trim(), 10);
        }
      }
    }

    if (known.englishTest === undefined) {
      const test = extractEnglishTest(text);
      if (test) extracted.englishTest = test;
    }

    if (known.englishScore === undefined && target?.key === 'englishScore') {
      const scoreMatch = text.match(/(\d(?:\.\d+)?)/);
      if (scoreMatch) extracted.englishScore = parseFloat(scoreMatch[1]);
    }

    if (known.workExperienceYears === undefined && target?.key === 'workExperienceYears') {
      const workMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i);
      if (workMatch) extracted.workExperienceYears = parseFloat(workMatch[1]);
      else if (/no experience|none|fresher/i.test(lower)) extracted.workExperienceYears = 0;
    }

    if (!known.preferredCountries || known.preferredCountries.length === 0) {
      const countries = extractCountries(text);
      if (countries.length > 0) extracted.preferredCountries = countries;
    }

    if (!known.preferredCourses || known.preferredCourses.length === 0) {
      if (target?.key === 'preferredCourses' && text.length > 2) {
        extracted.preferredCourses = text
          .split(/,| and /i)
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }

    if (known.preferredIntake === undefined && target?.key === 'preferredIntake') {
      const intakeMatch = text.match(/(fall|spring|summer|winter)\s*(20[2-3]\d)/i);
      if (intakeMatch) {
        extracted.preferredIntake = `${intakeMatch[1][0].toUpperCase()}${intakeMatch[1]
          .slice(1)
          .toLowerCase()} ${intakeMatch[2]}`;
      }
    }

    if (known.budgetMin === undefined || known.budgetMax === undefined) {
      const currency = extractCurrency(text);
      const budgetIsTarget = target?.key === 'budgetMin' || target?.key === 'budgetMax';
      if (budgetIsTarget || currency) {
        const rangeMatch = text.match(
          /(\d[\d,]*)\s*(?:k|,000)?\s*(?:-|to|–)\s*[$₹£€]?\s*(\d[\d,]*)\s*(?:k|,000)?/i
        );
        if (rangeMatch) {
          const min = normalizeMoney(rangeMatch[1], text);
          const max = normalizeMoney(rangeMatch[2], text);
          if (known.budgetMin === undefined) extracted.budgetMin = min;
          if (known.budgetMax === undefined) extracted.budgetMax = max;
        } else if (budgetIsTarget) {
          const single = extractNumber(text, /(\d[\d,]*)\s*(?:k)?/i);
          if (single !== undefined) {
            if (known.budgetMin === undefined) extracted.budgetMin = single;
            else if (known.budgetMax === undefined) extracted.budgetMax = single;
          }
        }
        if (currency) extracted.budgetCurrency = currency;
      }
    }

    return extracted;
  }
}

function normalizeMoney(raw: string, context: string): number {
  const num = parseFloat(raw.replace(/,/g, ''));
  if (/\d\s*k\b/i.test(context) && num < 1000) return num * 1000;
  return num;
}
