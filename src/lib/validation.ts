// Shared email/password validation helpers used by auth forms.

// Regex for a basic email address.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// A single password rule with a key, label and test predicate.
export interface PasswordRule {
  key: string;
  label: string;
  test: (value: string) => boolean;
}

// Rules a password must satisfy (length, case, digit, special char).
export const PASSWORD_RULES: PasswordRule[] = [
  { key: 'length', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { key: 'upper', label: 'One uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { key: 'lower', label: 'One lowercase letter', test: (v) => /[a-z]/.test(v) },
  { key: 'digit', label: 'One number', test: (v) => /\d/.test(v) },
  { key: 'special', label: 'One special character', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

// Returns true when the value passes every password rule.
export function passwordValid(value: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(value));
}

// Returns true when the value is a valid email address.
export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

// Keep only digits and cap length; used to sanitize numeric inputs.
export function digitsOnly(value: string, maxLength?: number): string {
  const digits = value.replace(/\D/g, '');
  return maxLength ? digits.slice(0, maxLength) : digits;
}
