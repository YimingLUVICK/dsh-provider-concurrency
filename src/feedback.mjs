export function classify(reason, failure) {
  if (reason === 'stop' || reason === 'tool-calls') return { kind: 'success' };
  if (reason !== 'error' || !failure ||
      ['AUTH', 'QUOTA', 'ACCOUNT_QUOTA', 'ABORTED', 'CANCELLED'].includes(failure.code)) {
    return { kind: 'neutral' };
  }
  // The pi-ai adapter can preserve the response status only in the failure message.
  const serverOverload = failure.code === 'SERVER' &&
    (/^\s*(?:HTTP\s+)?(?:503|529)\b/i.test(failure.message ?? '') ||
     /\boverloaded(?:_error)?\b|服务过载/i.test(failure.message ?? ''));
  if ([429, 503, 529].includes(failure.status) || ['RATE_LIMIT', 'OVERLOADED'].includes(failure.code) || serverOverload) {
    const retryAfter = failure.providerRetryAfterMs;
    return { kind: 'congestion', retryAfter: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined };
  }
  if (['TRANSPORT', 'TIMEOUT', 'STREAM_CLOSED'].includes(failure.code)) return { kind: 'transport' };
  return { kind: 'neutral' };
}
