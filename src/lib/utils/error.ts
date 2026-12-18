export function getErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    const obj = err as { message?: unknown; error?: unknown };
    if (Array.isArray(obj.message)) {
      const joined = obj.message.filter(Boolean).join(', ');
      if (joined) return joined;
    }
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error;
  }
  return fallback;
}
