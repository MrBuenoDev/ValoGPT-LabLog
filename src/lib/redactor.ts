export interface RedactionResult {
  text: string;
  count: number;
}

const PATTERNS: RegExp[] = [
  // Malaysian IC: 850101-01-1234
  /\b\d{6}-\d{2}-\d{4}\b/g,
  // Matric numbers: A1234567, WIA1234, 201945678 etc. (letter-prefixed or 8-10 digit IDs)
  /\b[A-Z]{1,3}\d{6,8}\b/g,
  /\b\d{8,10}\b/g,
  // Emails
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  // +60 international numbers and 01x mobile numbers
  /\+60[-\s]?\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}\b/g,
  /\b01[0-9][- ]?\d{3,4}[- ]?\d{4}\b/g,
];

/**
 * Masks Malaysian IC numbers, matric numbers, emails and phone numbers
 * with [REDACTED] before text leaves the browser.
 */
export function redactPersonalInfo(input: string): RedactionResult {
  let text = input;
  let count = 0;
  for (const pattern of PATTERNS) {
    text = text.replace(pattern, () => {
      count += 1;
      return "[REDACTED]";
    });
  }
  return { text, count };
}
