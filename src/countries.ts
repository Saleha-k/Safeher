export interface Country { iso: string; name: string; dial: string }
const raw: [string, string, string][] = [
  ['PK', 'Pakistan', '+92'], ['IN', 'India', '+91'], ['BD', 'Bangladesh', '+880'], ['AF', 'Afghanistan', '+93'], ['LK', 'Sri Lanka', '+94'], ['NP', 'Nepal', '+977'], ['MV', 'Maldives', '+960'],
  ['US', 'United States', '+1'], ['CA', 'Canada', '+1'], ['GB', 'United Kingdom', '+44'], ['AE', 'United Arab Emirates', '+971'], ['SA', 'Saudi Arabia', '+966'], ['QA', 'Qatar', '+974'],
  ['KW', 'Kuwait', '+965'], ['OM', 'Oman', '+968'], ['BH', 'Bahrain', '+973'], ['JO', 'Jordan', '+962'], ['LB', 'Lebanon', '+961'], ['TR', 'Türkiye', '+90'], ['IR', 'Iran', '+98'], ['IQ', 'Iraq', '+964'],
  ['EG', 'Egypt', '+20'], ['ZA', 'South Africa', '+27'], ['NG', 'Nigeria', '+234'], ['KE', 'Kenya', '+254'], ['MA', 'Morocco', '+212'], ['DZ', 'Algeria', '+213'], ['TN', 'Tunisia', '+216'],
  ['DE', 'Germany', '+49'], ['FR', 'France', '+33'], ['IT', 'Italy', '+39'], ['ES', 'Spain', '+34'], ['NL', 'Netherlands', '+31'], ['BE', 'Belgium', '+32'], ['CH', 'Switzerland', '+41'], ['AT', 'Austria', '+43'],
  ['SE', 'Sweden', '+46'], ['NO', 'Norway', '+47'], ['DK', 'Denmark', '+45'], ['FI', 'Finland', '+358'], ['IE', 'Ireland', '+353'], ['PT', 'Portugal', '+351'], ['PL', 'Poland', '+48'], ['GR', 'Greece', '+30'],
  ['RU', 'Russia', '+7'], ['KZ', 'Kazakhstan', '+7'], ['UA', 'Ukraine', '+380'], ['AZ', 'Azerbaijan', '+994'], ['UZ', 'Uzbekistan', '+998'],
  ['CN', 'China', '+86'], ['JP', 'Japan', '+81'], ['KR', 'South Korea', '+82'], ['HK', 'Hong Kong', '+852'], ['SG', 'Singapore', '+65'], ['MY', 'Malaysia', '+60'], ['ID', 'Indonesia', '+62'],
  ['TH', 'Thailand', '+66'], ['VN', 'Vietnam', '+84'], ['PH', 'Philippines', '+63'], ['AU', 'Australia', '+61'], ['NZ', 'New Zealand', '+64'],
  ['BR', 'Brazil', '+55'], ['MX', 'Mexico', '+52'], ['AR', 'Argentina', '+54'], ['CO', 'Colombia', '+57'], ['CL', 'Chile', '+56'],
]
export const COUNTRIES: Country[] = raw.map(([iso, name, dial]) => ({ iso, name, dial }))
export const flag = (iso: string) => String.fromCodePoint(...[...iso.toUpperCase()].map(c => 127397 + c.charCodeAt(0)))
const byLen = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length)
export function byDial(dial: string) { return COUNTRIES.find(c => c.dial === dial) ?? COUNTRIES[0] }
/** Resolve a typed number: an international "+..." number is split into country + local digits. */
export function resolvePhone(code: string, num: string) {
  const digits = num.replace(/\D/g, '')
  if (num.trim().startsWith('+') || num.trim().startsWith('00')) {
    const d = num.trim().startsWith('00') ? digits.slice(2) : digits
    const c = byLen.find(x => d.startsWith(x.dial.slice(1)))
    if (c) return { code: c.dial, local: d.slice(c.dial.length - 1).replace(/^0+/, '') }
  }
  return { code, local: digits.replace(/^0+/, '') }
}

/** National (local) number rules per country calling code: digits only, without the leading trunk 0. */
export interface PhoneRule { min: number; max: number; start?: RegExp; example: string; note?: string }
const R = (min: number, max: number, example: string, start?: RegExp, note?: string): PhoneRule => ({ min, max, example, start, note })
export const PHONE_RULES: Record<string, PhoneRule> = {
  '+92': R(10, 10, '3001234567', /^3/, 'Pakistan mobiles start with 3'),
  '+91': R(10, 10, '9876543210', /^[6-9]/, 'India mobiles start with 6, 7, 8 or 9'),
  '+880': R(10, 10, '1712345678', /^1/, 'Bangladesh mobiles start with 1'),
  '+93': R(9, 9, '701234567', /^7/), '+94': R(9, 9, '712345678', /^7/), '+977': R(10, 10, '9812345678', /^9/),
  '+960': R(7, 7, '7712345'), '+1': R(10, 10, '4155550123', /^[2-9]/),
  '+44': R(10, 10, '7400123456', /^7/, 'UK mobiles start with 7'), '+353': R(9, 9, '851234567', /^8/), '+7': R(10, 10, '9123456789', /^9/),
  '+971': R(9, 9, '501234567', /^5/), '+966': R(9, 9, '512345678', /^5/), '+974': R(8, 8, '33123456'), '+965': R(8, 8, '51234567'), '+968': R(8, 8, '92123456'), '+973': R(8, 8, '36001234'),
  '+962': R(9, 9, '790123456', /^7/), '+961': R(7, 8, '71123456'), '+90': R(10, 10, '5321234567', /^5/), '+98': R(10, 10, '9123456789', /^9/), '+964': R(10, 10, '7912345678', /^7/),
  '+20': R(10, 10, '1001234567', /^1/), '+27': R(9, 9, '821234567'), '+234': R(10, 10, '8021234567'), '+254': R(9, 9, '712345678'), '+212': R(9, 9, '612345678'), '+213': R(9, 9, '551234567'), '+216': R(8, 8, '20123456'),
  '+49': R(10, 11, '15123456789', /^1/), '+33': R(9, 9, '612345678', /^[67]/), '+39': R(9, 10, '3123456789', /^3/), '+34': R(9, 9, '612345678', /^[67]/), '+31': R(9, 9, '612345678', /^6/), '+32': R(9, 9, '470123456', /^4/),
  '+41': R(9, 9, '781234567', /^7/), '+43': R(10, 10, '6641234567', /^6/), '+46': R(9, 9, '701234567', /^7/), '+47': R(8, 8, '40612345'), '+45': R(8, 8, '20123456'), '+358': R(9, 10, '412345678', /^4/),
  '+351': R(9, 9, '912345678', /^9/), '+48': R(9, 9, '512345678'), '+30': R(10, 10, '6912345678', /^6/), '+380': R(9, 9, '501234567'), '+994': R(9, 9, '501234567'), '+998': R(9, 9, '901234567'),
  '+86': R(11, 11, '13123456789', /^1/), '+81': R(10, 10, '9012345678', /^[789]/), '+82': R(9, 10, '1012345678', /^1/), '+852': R(8, 8, '51234567'), '+65': R(8, 8, '81234567', /^[89]/),
  '+60': R(9, 10, '123456789', /^1/), '+66': R(9, 9, '812345678', /^[689]/), '+84': R(9, 9, '912345678'), '+63': R(10, 10, '9171234567', /^9/), '+62': R(9, 12, '81234567890', /^8/),
  '+61': R(9, 9, '412345678', /^4/), '+64': R(8, 10, '211234567'), '+55': R(10, 11, '11912345678'), '+52': R(10, 10, '5512345678'), '+54': R(10, 11, '91123456789'), '+57': R(10, 10, '3123456789', /^3/), '+56': R(9, 9, '912345678', /^9/),
}
const FALLBACK = R(7, 12, '1234567')
export const phoneRule = (dial: string) => PHONE_RULES[dial] ?? FALLBACK
/** Returns an error message, or null when the local number is valid for the country. */
export function phoneProblem(dial: string, local: string): string | null {
  const r = phoneRule(dial), n = byDial(dial).name
  if (!local) return 'Enter your phone number'
  if (local.length < r.min) return `${n} numbers have ${r.min === r.max ? r.min : `${r.min} to ${r.max}`} digits. You entered ${local.length}.`
  if (local.length > r.max) return `${n} numbers have at most ${r.max} digits.`
  if (r.start && !r.start.test(local)) return r.note ?? `That doesn\u2019t look like a ${n} mobile number.`
  return null
}
