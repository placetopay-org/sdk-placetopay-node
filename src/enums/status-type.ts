export const StatusType = {
  OK: 'OK',
  FAILED: 'FAILED',
  APPROVED: 'APPROVED',
  APPROVED_PARTIAL: 'APPROVED_PARTIAL',
  REJECTED: 'REJECTED',
  PENDING: 'PENDING',
  PENDING_VALIDATION: 'PENDING_VALIDATION',
  PENDING_CONFIRMATION: 'PENDING_CONFIRMATION',
  PARTIAL_EXPIRED: 'PARTIAL_EXPIRED',
  REFUNDED: 'REFUNDED',
  ERROR: 'ERROR',
  UNKNOWN: 'UNKNOWN',
} as const;

export type StatusType = (typeof StatusType)[keyof typeof StatusType];

const STATUS_TYPES: readonly string[] = Object.values(StatusType);

/**
 * Resolves a status by its name, any value not recognized maps to UNKNOWN.
 */
export function toStatusType(name: string): StatusType {
  return STATUS_TYPES.includes(name) ? (name as StatusType) : StatusType.UNKNOWN;
}
