const MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match. Check them and try again.',
  email_not_confirmed: 'Please confirm your email first, using the link we sent you.',
  user_already_exists: 'An account with this email already exists.',
  email_exists: 'An account with this email already exists.',
  email_address_invalid: 'Please enter a valid email address.',
  same_password: 'Your new password must be different from the old one.',
  over_email_send_rate_limit: 'Too many emails requested. Please wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a few minutes and try again.',
  signup_disabled: 'New accounts can’t be created right now.',
  user_banned: 'This account has been suspended.',
  session_not_found: 'Your reset link has expired. Please request a new one.',
};

type ErrorLike = { code?: string; message?: string; name?: string; status?: number };

/** Turns an auth or network error into something worth showing to a user. */
export function getAuthErrorMessage(error: unknown, fallback: string): string {
  const { code, message = '', name, status } = (error ?? {}) as ErrorLike;

  // Supabase's own text says which password rule failed.
  if (code === 'weak_password' && message) return message;
  if (code && code in MESSAGES) return MESSAGES[code];
  if (status === 429) return MESSAGES.over_request_rate_limit;
  if (
    (name === 'AuthRetryableFetchError' && !status) ||
    /failed to fetch|load failed|networkerror/i.test(message)
  ) {
    return 'We couldn’t reach SalatHub. Check your internet connection and try again.';
  }
  return fallback;
}

export function isEmailTakenError(error: unknown): boolean {
  const code = (error as ErrorLike | null)?.code;
  return code === 'user_already_exists' || code === 'email_exists';
}
