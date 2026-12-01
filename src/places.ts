/** Built-in places so search works even when online geocoding is blocked. Coordinates are approximate. */
export interface Gaz { name: string; area: string; lat: number; lng: number }
export const GAZETTEER: Gaz[] = [
  { name: 'Lahore', area: 'Punjab', lat: 31.5204, lng: 74.3587 }, { name: 'Karachi', area: 'Sindh', lat: 24.8607, lng: 67.0011 }, { name: 'Islamabad', area: 'Capital Territory', lat: 33.6844, lng: 73.0479 },
  { name: 'Rawalpindi', area: 'Punjab', lat: 33.5651, lng: 73.0169 }, { name: 'Faisalabad', area: 'Punjab', lat: 31.4504, lng: 73.135 }, { name: 'Multan', area: 'Punjab', lat: 30.1575, lng: 71.5249 },
  { name: 'Peshawar', area: 'Khyber Pakhtunkhwa', lat: 34.0151, lng: 71.5249 }, { name: 'Quetta', area: 'Balochistan', lat: 30.1798, lng: 66.975 }, { name: 'Sialkot', area: 'Punjab', lat: 32.4945, lng: 74.5229 },
  { name: 'Gujranwala', area: 'Punjab', lat: 32.1877, lng: 74.1945 }, { name: 'Hyderabad', area: 'Sindh', lat: 25.396, lng: 68.3578 },
  { name: 'Liberty Market', area: 'Gulberg, Lahore', lat: 31.5105, lng: 74.3438 }, { name: 'Gulberg', area: 'Lahore', lat: 31.5204, lng: 74.3487 }, { name: 'Mall Road', area: 'Lahore', lat: 31.5497, lng: 74.3436 },
  { name: 'Model Town', area: 'Lahore', lat: 31.485, lng: 74.3215 }, { name: 'Johar Town', area: 'Lahore', lat: 31.4697, lng: 74.2728 }, { name: 'Faisal Town', area: 'Lahore', lat: 31.4816, lng: 74.3033 },
  { name: 'FAST NUCES Lahore', area: 'Faisal Town, Lahore', lat: 31.4816, lng: 74.3033 }, { name: 'DHA Phase 5', area: 'Lahore', lat: 31.465, lng: 74.4 }, { name: 'LUMS', area: 'Lahore', lat: 31.4707, lng: 74.4115 },
  { name: 'UET Lahore', area: 'Lahore', lat: 31.5788, lng: 74.3568 }, { name: 'Packages Mall', area: 'Lahore', lat: 31.4697, lng: 74.3572 }, { name: 'Emporium Mall', area: 'Johar Town, Lahore', lat: 31.4675, lng: 74.2663 },
  { name: 'Lahore Railway Station', area: 'Lahore', lat: 31.5775, lng: 74.3359 }, { name: 'Allama Iqbal Airport', area: 'Lahore', lat: 31.5216, lng: 74.4036 }, { name: 'Badshahi Mosque', area: 'Lahore', lat: 31.5883, lng: 74.3109 },
  { name: 'Lahore Fort', area: 'Lahore', lat: 31.5889, lng: 74.3149 }, { name: 'Minar-e-Pakistan', area: 'Lahore', lat: 31.5925, lng: 74.3095 }, { name: 'Anarkali Bazaar', area: 'Lahore', lat: 31.5655, lng: 74.3087 },
  { name: 'Clifton', area: 'Karachi', lat: 24.8138, lng: 67.03 }, { name: 'Saddar', area: 'Karachi', lat: 24.8546, lng: 67.0207 }, { name: 'Karachi Airport', area: 'Karachi', lat: 24.9065, lng: 67.1608 },
  { name: 'F-7 Markaz', area: 'Islamabad', lat: 33.7215, lng: 73.056 }, { name: 'Blue Area', area: 'Islamabad', lat: 33.7077, lng: 73.0551 }, { name: 'Faisal Mosque', area: 'Islamabad', lat: 33.7295, lng: 73.0372 },
]
export const searchGazetteer = (q: string) => {
  const t = q.trim().toLowerCase(); if (!t) return []
  return GAZETTEER.filter(g => (g.name + ' ' + g.area).toLowerCase().includes(t)).slice(0, 6)
}
