import { StudentProfile } from '../types';

// Single source of truth for what Edu needs to learn about a student, in the
// order it prefers to ask (earlier fields unlock better phrasing of later
// questions — e.g. we ask the name before referring to the student by name).
// Nothing here is a "hardcoded script": the conversation engine consults
// this list purely to decide WHAT is still missing, and generates varied,
// context-aware phrasing for HOW to ask (see conversationEngine.ts).

export interface FieldSpec {
  key: keyof StudentProfile;
  label: string;
  required: boolean;
  askPrompts: string[]; // varied phrasings; engine also adapts based on context
}

export const FIELD_SPECS: FieldSpec[] = [
  {
    key: 'fullName',
    label: 'full name',
    required: true,
    askPrompts: [
      "I'm Edu, your AI study-abroad counselor. What should I call you?",
      "To get started, could you tell me your full name?",
    ],
  },
  {
    key: 'highestQualification',
    label: 'highest qualification',
    required: true,
    askPrompts: [
      "What's your highest qualification so far — e.g. Bachelor's in Computer Science?",
      'Tell me a bit about your academic background — what did you study, and what degree?',
    ],
  },
  {
    key: 'cgpa',
    label: 'CGPA / percentage',
    required: true,
    askPrompts: [
      "What's your CGPA or percentage (and out of what scale, e.g. 8.2/10)?",
      'How would you describe your academic performance — do you have a CGPA or percentage handy?',
    ],
  },
  {
    key: 'graduationYear',
    label: 'graduation year',
    required: true,
    askPrompts: [
      'Which year did you graduate, or which year will you graduate?',
      "What's your (expected) graduation year?",
    ],
  },
  {
    key: 'activeBacklogs',
    label: 'active backlogs',
    required: true,
    askPrompts: [
      'Do you currently have any active backlogs or pending re-exams? If so, how many?',
      "One more academic detail — any active backlogs right now? It's fine if the answer is zero.",
    ],
  },
  {
    key: 'englishTest',
    label: 'English proficiency test',
    required: true,
    askPrompts: [
      'Have you taken IELTS, TOEFL, PTE, or Duolingo? If not yet, that\'s okay too — just let me know.',
      "What's your English proficiency test status — IELTS, TOEFL, PTE, Duolingo, or none yet?",
    ],
  },
  {
    key: 'englishScore',
    label: 'English test score',
    required: false,
    askPrompts: ['And what score did you get on that test?'],
  },
  {
    key: 'workExperienceYears',
    label: 'work experience',
    required: false,
    askPrompts: [
      'Do you have any full-time work experience? If so, how many years?',
    ],
  },
  {
    key: 'preferredCountries',
    label: 'preferred study destinations',
    required: true,
    askPrompts: [
      'Which countries are you considering for your studies — the US, UK, Canada, Australia, Germany, somewhere else?',
      'Any particular countries you have in mind, or should I suggest some based on your profile?',
    ],
  },
  {
    key: 'preferredCourses',
    label: 'preferred course/field',
    required: true,
    askPrompts: [
      'What course or field would you like to pursue — e.g. MS Computer Science, MBA, Data Science?',
    ],
  },
  {
    key: 'preferredIntake',
    label: 'preferred intake',
    required: false,
    askPrompts: [
      'Do you have a target intake in mind, like Fall 2027 or Spring 2027?',
    ],
  },
  {
    key: 'budgetMin',
    label: 'budget (minimum)',
    required: true,
    askPrompts: [
      "Let's talk budget — what's the total amount you're comfortable spending per year, including tuition and living costs?",
      "What's your approximate yearly budget for studying abroad, and in which currency?",
    ],
  },
  {
    key: 'budgetMax',
    label: 'budget (maximum)',
    required: true,
    askPrompts: [
      "And what's the upper limit you could stretch to if a university is a great fit?",
    ],
  },
];

export function nextMissingField(profile: Partial<StudentProfile>): FieldSpec | null {
  for (const spec of FIELD_SPECS) {
    if (spec.required && (profile[spec.key] === undefined || profile[spec.key] === null)) {
      return spec;
    }
  }
  // once required fields are done, offer optional ones
  for (const spec of FIELD_SPECS) {
    if (!spec.required && profile[spec.key] === undefined) {
      return spec;
    }
  }
  return null;
}

function isFilled(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'number') return !Number.isNaN(value);
  return true;
}

export function profileCompleteness(profile: Partial<StudentProfile>): number {
  const required = FIELD_SPECS.filter((f) => f.required);
  if (required.length === 0) return 0;
  const filled = required.filter((f) => isFilled(profile[f.key]));
  return Math.round((filled.length / required.length) * 100);
}
