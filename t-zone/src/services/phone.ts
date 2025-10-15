export function normalizePhoneVN(input: string): { raw: string; e164: string } {
  const digits = (input || '').replace(/[^\d+]/g, '')
  let raw = digits.replace(/^\+/, '')
  // If starts with 84..., keep as country code, else if starts with 0, strip 0
  if (raw.startsWith('84')) {
    return { raw: raw.replace(/^84/, '0'), e164: '+' + raw }
  }
  if (raw.startsWith('0')) {
    const without0 = raw.replace(/^0/, '')
    return { raw, e164: '+84' + without0 }
  }
  // Fallback assume missing leading 0
  if (raw.length >= 9 && raw.length <= 10) {
    return { raw: '0' + raw, e164: '+84' + raw }
  }
  // If already +...
  if (digits.startsWith('+')) {
    return { raw: '0' + digits.replace(/^\+84/, ''), e164: digits }
  }
  return { raw: input, e164: input }
}


