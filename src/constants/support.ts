import type { SupportStatus, SupportTopic } from '@/types';

export const SUPPORT_TOPIC_LABELS: Record<SupportTopic, string> = {
  question: 'Question',
  problem: 'Problem',
  billing: 'Billing',
  suggestion: 'Suggestion',
};

export const SUPPORT_STATUS_LABELS: Record<SupportStatus, string> = {
  open: 'Open',
  answered: 'Answered',
  closed: 'Closed',
};

/** Also enforced by the support tables. */
export const SUPPORT_MESSAGE_MAX = 4000;
