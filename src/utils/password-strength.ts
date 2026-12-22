/**
 * Calculates password strength based on various criteria
 * @param password The password to evaluate
 * @returns Strength score from 0 to 5
 */
export function calculatePasswordStrength(password: string): number {
  if (!password) return 0;

  if (password.length < 8) return 1;

  // Length counts for more than character variety: "Abcdefg1" is only fair.
  const kinds = [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(re => re.test(password)).length;

  let score = 1;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  if (kinds >= 3) score += 1;
  if (kinds === 4) score += 1;

  return score;
}

/**
 * Gets the label and color for a password strength score
 * @param score The password strength score (0-5)
 * @returns Object containing label text and color class
 */
export function getPasswordStrengthLabel(score: number): { label: string; color: string } {
  switch (score) {
    case 0:
      return { label: 'Very Weak', color: 'bg-destructive' };
    case 1:
      return { label: 'Weak', color: 'bg-destructive' };
    case 2:
      return { label: 'Fair', color: 'bg-gold' };
    case 3:
      return { label: 'Good', color: 'bg-gold' };
    case 4:
      return { label: 'Strong', color: 'bg-primary' };
    case 5:
      return { label: 'Very Strong', color: 'bg-primary' };
    default:
      return { label: 'Very Weak', color: 'bg-destructive' };
  }
}
