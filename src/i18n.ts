import { useSyncExternalStore } from 'react'

/** English / Urdu switch. The app is written in English; this layer swaps every visible string for its Urdu
 *  version (and flips the layout right to left) without touching the screens. Strings with no entry stay in English. */
export type Lang = 'en' | 'ur'

const KEY = 'sh.lang'
let lang: Lang = 'en'
try { if (localStorage.getItem(KEY) === 'ur') lang = 'ur' } catch { /* storage blocked */ }
const subs = new Set<() => void>()
export const getLang = () => lang
export function setLang(l: Lang) {
  lang = l
  try { localStorage.setItem(KEY, l) } catch { /* storage blocked */ }
  applyDoc()
  walk(document.body)
  subs.forEach(f => f())
}
export function useLang(): Lang { return useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, getLang) }

const P: [string, string][] = [
  // ---- brand, navigation, common
  ['SafeHer', 'سیف ہر'], ['Home', 'ہوم'], ['Safety Map', 'سیفٹی میپ'], ['Check-In', 'چیک اِن'], ['Check-in', 'چیک اِن'], ['Trusted Circle', 'قابلِ اعتماد حلقہ'], ['More', 'مزید'],
  ['Main', 'مین'], ['Settings', 'ترتیبات'], ['Back', 'واپس'], ['Back to Home', 'ہوم پر واپس'], ['Close', 'بند کریں'], ['Cancel', 'منسوخ کریں'], ['Continue', 'جاری رکھیں'], ['Done', 'مکمل'],
  ['Save', 'محفوظ کریں'], ['Delete', 'حذف کریں'], ['Remove', 'ہٹائیں'], ['Clear', 'صاف کریں'], ['Try again', 'دوبارہ کوشش کریں'], ['Search', 'تلاش'], ['Show', 'دکھائیں'], ['Hide', 'چھپائیں'],
  ['Show password', 'پاس ورڈ دکھائیں'], ['Hide password', 'پاس ورڈ چھپائیں'], ['Start', 'شروع کریں'], ['Start again', 'دوبارہ شروع کریں'], ['Skip for now', 'ابھی چھوڑیں'], ['Verify', 'تصدیق کریں'],
  ['Name', 'نام'], ['Phone', 'فون'], ['Phone number', 'فون نمبر'], ['Password', 'پاس ورڈ'], ['Your name', 'آپ کا نام'], ['Label', 'لیبل'], ['Message', 'پیغام'], ['Account', 'اکاؤنٹ'], ['Data', 'ڈیٹا'],
  ['Language', 'زبان'], ['English', 'English'], ['اردو', 'اردو'], ['Choose the app language.', 'ایپ کی زبان منتخب کریں۔'],
  ['Today', 'آج'], ['Tomorrow', 'کل'], ['Once', 'ایک بار'], ['Every day', 'ہر روز'], ['Hour', 'گھنٹہ'], ['Minute', 'منٹ'], ['AM or PM', 'صبح یا شام'], ['AM', 'صبح'], ['PM', 'شام'],
  ['seconds', 'سیکنڈ'], ['Stars', 'ستارے'], ['Other', 'دیگر'], ['Contact', 'رابطہ'], ['Together', 'ایک ساتھ'],
  ['Mon', 'پیر'], ['Tue', 'منگل'], ['Wed', 'بدھ'], ['Thu', 'جمعرات'], ['Fri', 'جمعہ'], ['Sat', 'ہفتہ'], ['Sun', 'اتوار'],
  // ---- sign up, login, otp
  ['Create an account', 'اکاؤنٹ بنائیں'], ['Create your account', 'اپنا اکاؤنٹ بنائیں'], ['Your name, number and a password. We’ll text you a code to confirm it’s you.', 'اپنا نام، نمبر اور پاس ورڈ درج کریں۔ تصدیق کے لیے ہم آپ کو ایک کوڈ بھیجیں گے۔'],
  ['Your name, number and a password. We\'ll text you a code to confirm it\'s you.', 'اپنا نام، نمبر اور پاس ورڈ درج کریں۔ تصدیق کے لیے ہم آپ کو ایک کوڈ بھیجیں گے۔'],
  ['At least 8 characters with a letter and a number.', 'کم از کم 8 حروف، جن میں ایک حرف اور ایک عدد ہو۔'],
  ['Send code', 'کوڈ بھیجیں'], ['Sending…', 'بھیجا جا رہا ہے…'], ['Checking…', 'جانچ ہو رہی ہے…'], ['Already have an account?', 'پہلے سے اکاؤنٹ ہے؟'], ['New here?', 'نئے ہیں؟'], ['Log in', 'لاگ اِن کریں'],
  ['Welcome back', 'خوش آمدید'], ['Log in with your number and password. We’ll text you a code to confirm it’s you.', 'اپنے نمبر اور پاس ورڈ سے لاگ اِن کریں۔ تصدیق کے لیے ہم آپ کو ایک کوڈ بھیجیں گے۔'],
  ['Log in with your number and password. We\'ll text you a code to confirm it\'s you.', 'اپنے نمبر اور پاس ورڈ سے لاگ اِن کریں۔ تصدیق کے لیے ہم آپ کو ایک کوڈ بھیجیں گے۔'],
  ['Enter your password', 'اپنا پاس ورڈ درج کریں'], ['Please enter your name', 'براہِ کرم اپنا نام درج کریں'], ['Password must be at least 8 characters', 'پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے'],
  ['Password needs at least one letter and one number', 'پاس ورڈ میں کم از کم ایک حرف اور ایک عدد ہونا ضروری ہے'], ['Enter your phone number', 'اپنا فون نمبر درج کریں'],
  ['We sent a 6-digit code to', 'ہم نے 6 ہندسوں کا کوڈ بھیجا ہے:'], ['Resend code', 'کوڈ دوبارہ بھیجیں'], ['Enter the 6-digit code', '6 ہندسوں کا کوڈ درج کریں'], ['Enter the code', 'کوڈ درج کریں'],
  ['That code is not right. Try again.', 'یہ کوڈ درست نہیں۔ دوبارہ کوشش کریں۔'], ['Incorrect code', 'کوڈ غلط ہے'], ['That code has expired. Ask for a new one.', 'اس کوڈ کی میعاد ختم ہو گئی ہے۔ نیا کوڈ منگوائیں۔'],
  ['No account for this number', 'اس نمبر پر کوئی اکاؤنٹ نہیں'], ['Demo message (no SMS provider connected)', 'ڈیمو پیغام (SMS سروس منسلک نہیں)'], ['Your SafeHer code is', 'آپ کا سیف ہر کوڈ ہے'],
  ['Prototype: no real SMS is sent. The code appears on the next screen.', 'پروٹوٹائپ: اصل SMS نہیں بھیجا جاتا۔ کوڈ اگلی اسکرین پر نظر آئے گا۔'],
  ['Account created', 'اکاؤنٹ بن گیا'], ['Search country', 'ملک تلاش کریں'], ['Search country or code', 'ملک یا کوڈ تلاش کریں'], ['Matching countries', 'مماثل ممالک'], ['No match', 'کوئی نتیجہ نہیں'],
  ['Enter', 'درج کریں'], ['Backspace', 'مٹائیں'],
  // ---- contact setup / trusted circle
  ['Add your trusted contacts', 'اپنے قابلِ اعتماد رابطے شامل کریں'], ['Allow access to contacts', 'رابطوں تک رسائی دیں'], ['Choose people from your phone', 'اپنے فون سے لوگوں کو منتخب کریں'],
  ['Add manually', 'خود شامل کریں'], ['From my contacts', 'میرے رابطوں سے'], ['Add contact', 'رابطہ شامل کریں'], ['Add one', 'ایک شامل کریں'], ['Contact name', 'رابطے کا نام'], ['Contact phone number', 'رابطے کا فون نمبر'],
  ['Relationship', 'رشتہ'], ['Mother', 'والدہ'], ['Father', 'والد'], ['Sister', 'بہن'], ['Brother', 'بھائی'], ['Friend', 'دوست'], ['Partner', 'ساتھی'], ['Colleague', 'ساتھی کارکن'], ['Mum', 'امی'],
  ['Type a name, number and relationship', 'نام، نمبر اور رشتہ درج کریں'], ['Enter a name', 'نام درج کریں'], ['Name updated', 'نام اپ ڈیٹ ہو گیا'],
  ['Who can see my location?', 'میری لوکیشن کون دیکھ سکتا ہے؟'], ['Pick the people in your Trusted Circle who can see you.', 'اپنے قابلِ اعتماد حلقے میں سے وہ لوگ منتخب کریں جو آپ کو دیکھ سکیں۔'],
  ['Only the people you select can see your location, and you can stop sharing any time.', 'صرف منتخب لوگ آپ کی لوکیشن دیکھ سکتے ہیں، اور آپ کسی بھی وقت شیئرنگ روک سکتی ہیں۔'],
  ['Confirm Sharing', 'شیئرنگ کی تصدیق کریں'], ['Sharing details', 'شیئرنگ کی تفصیل'], ['Stop sharing', 'شیئرنگ روکیں'], ['Stopped sharing', 'شیئرنگ روک دی گئی'], ['No one selected', 'کوئی منتخب نہیں'], ['Nobody selected.', 'کوئی منتخب نہیں۔'],
  ['Review who will see your live location.', 'دیکھ لیں کہ آپ کی لائیو لوکیشن کون دیکھے گا۔'], ['Your circle is empty. Add someone you trust to get started.', 'آپ کا حلقہ خالی ہے۔ شروع کرنے کے لیے کسی قابلِ اعتماد شخص کو شامل کریں۔'],
  ['You need a trusted contact first.', 'پہلے ایک قابلِ اعتماد رابطہ شامل کریں۔'], ['Add at least one trusted contact first', 'پہلے کم از کم ایک قابلِ اعتماد رابطہ شامل کریں'],
  ['They’ll be alerted when you need help. Add at least one.', 'آپ کو مدد کی ضرورت ہو تو انہیں اطلاع دی جائے گی۔ کم از کم ایک شامل کریں۔'],
  ['They will not be alerted when you need help.', 'آپ کو مدد کی ضرورت ہو تو انہیں اطلاع نہیں دی جائے گی۔'], ['Delivered to', 'پہنچایا گیا:'],
  ['No contacts were selected.', 'کوئی رابطہ منتخب نہیں کیا گیا۔'], ['No contacts with phone numbers were selected.', 'فون نمبر والا کوئی رابطہ منتخب نہیں کیا گیا۔'],
  ['Access to contacts was not allowed. Tap “Add manually” to enter them.', 'رابطوں تک رسائی کی اجازت نہیں ملی۔ انہیں درج کرنے کے لیے “خود شامل کریں” دبائیں۔'],
  ['Your browser can’t open your contacts here. Tap “Add manually” to enter them.', 'آپ کا براؤزر یہاں رابطے نہیں کھول سکتا۔ انہیں درج کرنے کے لیے “خود شامل کریں” دبائیں۔'],
  // ---- home, sos, countdown, sent
  ['SOS', 'SOS'], ['SOS. Press and hold to send an alert', 'SOS۔ الرٹ بھیجنے کے لیے دبائے رکھیں'], ['Fake Call', 'جعلی کال'], ['Fake call', 'جعلی کال'], ['Incoming call', 'آنے والی کال'], ['Phone call', 'فون کال'], ['Accept', 'قبول کریں'], ['Decline', 'مسترد کریں'],
  ['Walk Safer,', 'محفوظ چلیں،'], ['Share your location,', 'اپنی لوکیشن شیئر کریں،'], ['Your privacy comes first.', 'آپ کی پرائیویسی سب سے پہلے۔'],
  ['Countdown', 'الٹی گنتی'], ['Sending alert', 'الرٹ بھیجا جا رہا ہے'], ['Alerting', 'اطلاع دی جا رہی ہے'], ['Cancel Alert', 'الرٹ منسوخ کریں'], ['Alert my circle now', 'ابھی اپنے حلقے کو اطلاع دیں'],
  ['Your Trusted Circle will be alerted with your live location.', 'آپ کے قابلِ اعتماد حلقے کو آپ کی لائیو لوکیشن کے ساتھ اطلاع دی جائے گی۔'], ['Alert sent', 'الرٹ بھیج دیا گیا'],
  ['Stay where it is safe. Help is on the way from your circle. If you are in danger, also call', 'کسی محفوظ جگہ پر رہیں۔ آپ کے حلقے کی طرف سے مدد آ رہی ہے۔ اگر آپ خطرے میں ہیں تو یہ نمبر بھی ملائیں:'],
  ['(Police) or', '(پولیس) یا'], ['(Rescue).', '(ریسکیو)۔'], ['Prototype: alerts are simulated and no real messages are sent.', 'پروٹوٹائپ: الرٹ فرضی ہیں اور کوئی اصل پیغام نہیں بھیجا جاتا۔'],
  ['In an emergency (Pakistan)', 'ہنگامی صورت میں (پاکستان)'], ['Police: 15 · Rescue: 1122', 'پولیس: 15 · ریسکیو: 1122'], ['Use caution', 'احتیاط کریں'], ['Promise', 'وعدہ'],
  ['Hold to activate', 'فعال کرنے کے لیے دبائے رکھیں'], ['How long you press the SOS button.', 'SOS بٹن کو کتنی دیر دبانا ہے۔'], ['Cancel window', 'منسوخی کی مہلت'], ['Time to cancel before the alert is sent.', 'الرٹ بھیجنے سے پہلے منسوخ کرنے کا وقت۔'],
  ['Hold duration', 'دبانے کا دورانیہ'], ['Alert message', 'الرٹ کا پیغام'], ['Share live location with SOS', 'SOS کے ساتھ لائیو لوکیشن شیئر کریں'], ['Share location on SOS', 'SOS پر لوکیشن شیئر کریں'], ['Vibration feedback', 'وائبریشن'], ['Vibration', 'وائبریشن'],
  // ---- check-in / journey
  ['New check-in', 'نیا چیک اِن'], ['Check in by a set time', 'مقررہ وقت تک چیک اِن کریں'], ['Check in by', 'اس وقت تک چیک اِن کریں'], ['SAVED CHECK-INS', 'محفوظ چیک اِن'], ['Save this check-in', 'یہ چیک اِن محفوظ کریں'],
  ['Choose a clock time like 5:30 PM. If you haven\'t confirmed you\'re safe by then, your Trusted Circle is alerted.', 'گھڑی کا وقت منتخب کریں، جیسے شام 5:30۔ اگر آپ نے تب تک اپنی خیریت کی تصدیق نہ کی تو آپ کے قابلِ اعتماد حلقے کو اطلاع دی جائے گی۔'],
  ['Choose a clock time like 5:30 PM. If you haven’t confirmed you’re safe by then, your Trusted Circle is alerted.', 'گھڑی کا وقت منتخب کریں، جیسے شام 5:30۔ اگر آپ نے تب تک اپنی خیریت کی تصدیق نہ کی تو آپ کے قابلِ اعتماد حلقے کو اطلاع دی جائے گی۔'],
  ['Label (e.g. Reach home)', 'لیبل (مثلاً گھر پہنچنا)'], ['Test: set to 1 minute from now', 'ٹیسٹ: اب سے 1 منٹ بعد مقرر کریں'], ['Start Check-In', 'چیک اِن شروع کریں'], ['Journey', 'سفر'], ['Journey in progress', 'سفر جاری ہے'], ['No journey in progress.', 'کوئی سفر جاری نہیں۔'], ['Start one', 'ایک شروع کریں'],
  ['I Have Arrived Safely', 'میں خیریت سے پہنچ گئی ہوں'], ['Extend Timer', 'وقت بڑھائیں'], ['Extend timer', 'وقت بڑھائیں'], ['Confirm Extension', 'توسیع کی تصدیق کریں'], ['Cancel this check-in', 'یہ چیک اِن منسوخ کریں'], ['Resume journey', 'سفر جاری رکھیں'],
  ['Arrived safely', 'خیریت سے پہنچ گئیں'], ['Confirm Arrival', 'پہنچنے کی تصدیق کریں'], ['Arrival confirmed', 'پہنچنے کی تصدیق ہو گئی'], ['Glad you made it. Your Trusted Circle has been told you\'re safe.', 'خوشی ہوئی کہ آپ پہنچ گئیں۔ آپ کے قابلِ اعتماد حلقے کو بتا دیا گیا ہے کہ آپ محفوظ ہیں۔'],
  ['Glad you made it. Your Trusted Circle has been told you’re safe.', 'خوشی ہوئی کہ آپ پہنچ گئیں۔ آپ کے قابلِ اعتماد حلقے کو بتا دیا گیا ہے کہ آپ محفوظ ہیں۔'],
  ['Grace period', 'اضافی مہلت'], ['If you haven\'t confirmed arrival this long after your check-in time, your Trusted Circle is alerted.', 'اگر چیک اِن کے وقت کے اتنی دیر بعد تک آپ نے پہنچنے کی تصدیق نہ کی تو آپ کے قابلِ اعتماد حلقے کو اطلاع دی جائے گی۔'],
  ['If you haven’t confirmed arrival this long after your check-in time, your Trusted Circle is alerted.', 'اگر چیک اِن کے وقت کے اتنی دیر بعد تک آپ نے پہنچنے کی تصدیق نہ کی تو آپ کے قابلِ اعتماد حلقے کو اطلاع دی جائے گی۔'],
  ['Delete saved check-in', 'محفوظ چیک اِن حذف کریں'], ['Delete this check-in?', 'یہ چیک اِن حذف کریں؟'], ['This saved check-in', 'یہ محفوظ چیک اِن'],
  // ---- map
  ['Search a place or area', 'کوئی جگہ یا علاقہ تلاش کریں'], ['Search for a place', 'کوئی جگہ تلاش کریں'], ['Clear search', 'تلاش صاف کریں'], ['Searching online…', 'آن لائن تلاش جاری ہے…'], ['Safer spots', 'محفوظ جگہیں'],
  ['No places found. Try another spelling or tap the map to drop a pin.', 'کوئی جگہ نہیں ملی۔ دوسرے ہجے آزمائیں یا پن لگانے کے لیے نقشے پر ٹیپ کریں۔'], ['No ratings yet. Search or tap the map to add a place.', 'ابھی کوئی ریٹنگ نہیں۔ جگہ شامل کرنے کے لیے تلاش کریں یا نقشے پر ٹیپ کریں۔'],
  ['Find my location', 'میری لوکیشن تلاش کریں'], ['Use my location', 'میری لوکیشن استعمال کریں'], ['Use approximate location', 'اندازاً لوکیشن استعمال کریں'], ['Set it on the map', 'نقشے پر خود مقرر کریں'],
  ['Rate', 'ریٹنگ دیں'], ['Rate This Place', 'اس جگہ کو ریٹ کریں'], ['Rate how safe it feels.', 'بتائیں کہ یہ جگہ کتنی محفوظ لگتی ہے۔'], ['How safe did you feel here?', 'یہاں آپ نے خود کو کتنا محفوظ محسوس کیا؟'], ['Save rating', 'ریٹنگ محفوظ کریں'], ['Rating saved', 'ریٹنگ محفوظ ہو گئی'],
  ['New place', 'نئی جگہ'], ['Pinned place', 'پن کی گئی جگہ'], ['Place name', 'جگہ کا نام'], ['Name this place (e.g. Bus stop)', 'اس جگہ کا نام رکھیں (مثلاً بس اسٹاپ)'],
  ['Your location is set', 'آپ کی لوکیشن مقرر ہو گئی'], ['Tap the map where you are right now.', 'نقشے پر وہ جگہ ٹیپ کریں جہاں آپ ابھی ہیں۔'], ['Location isn’t available here', 'یہاں لوکیشن دستیاب نہیں'], ['Location isn’t available here.', 'یہاں لوکیشن دستیاب نہیں۔'],
  ['Couldn’t get location', 'لوکیشن حاصل نہیں ہو سکی'], ['Couldn’t get location. Tap the map to set home instead.', 'لوکیشن حاصل نہیں ہو سکی۔ اس کی جگہ نقشے پر ٹیپ کر کے گھر مقرر کریں۔'],
  ['Couldn’t get your location. Check that location is turned on.', 'آپ کی لوکیشن حاصل نہیں ہو سکی۔ دیکھیں کہ لوکیشن آن ہے۔'], ['This browser can’t share your location.', 'یہ براؤزر آپ کی لوکیشن شیئر نہیں کر سکتا۔'],
  ['Location permission is off. Allow it for this site in your browser settings, then tap Try again.', 'لوکیشن کی اجازت بند ہے۔ براؤزر کی ترتیبات میں اس سائٹ کے لیے اجازت دیں، پھر “دوبارہ کوشش کریں” دبائیں۔'],
  ['Your phone only shares its exact location with a secure (https) link. You opened this from a file or chat, so it is blocked. You can use an approximate location, or set your position yourself.', 'آپ کا فون صرف محفوظ (https) لنک کو اپنی درست لوکیشن دیتا ہے۔ آپ نے اسے فائل یا چیٹ سے کھولا ہے، اس لیے یہ بند ہے۔ آپ اندازاً لوکیشن استعمال کر سکتی ہیں یا اپنی جگہ خود مقرر کر سکتی ہیں۔'],
  ['Your phone only shares its exact location with a secure (https) link…', 'آپ کا فون صرف محفوظ (https) لنک کو اپنی درست لوکیشن دیتا ہے…'],
  ['Couldn’t work out an approximate location either. Use “Set it on the map” instead.', 'اندازاً لوکیشن بھی معلوم نہیں ہو سکی۔ اس کی جگہ “نقشے پر خود مقرر کریں” استعمال کریں۔'],
  ['Street map unavailable here, so this is a simple sketch. Pins, search and ratings still work. The real street map shows when you run the app on your computer.', 'یہاں اصل نقشہ دستیاب نہیں، اس لیے یہ سادہ خاکہ ہے۔ پن، تلاش اور ریٹنگ پھر بھی کام کرتی ہیں۔ کمپیوٹر پر ایپ چلانے سے اصل نقشہ نظر آئے گا۔'],
  ['Tiles © Esri, HERE, Garmin, OpenStreetMap contributors', 'نقشہ © Esri, HERE, Garmin, OpenStreetMap contributors'],
  ['Home location', 'گھر کی لوکیشن'], ['Home location saved', 'گھر کی لوکیشن محفوظ ہو گئی'], ['Home set to your current location', 'گھر آپ کی موجودہ لوکیشن پر مقرر ہو گیا'], ['No home location set', 'گھر کی لوکیشن مقرر نہیں'], ['Tap the map to set where home is, or use your current location.', 'گھر کی جگہ مقرر کرنے کے لیے نقشے پر ٹیپ کریں یا موجودہ لوکیشن استعمال کریں۔'],
  // ---- settings
  ['Fake call', 'جعلی کال'], ['Caller name', 'کال کرنے والے کا نام'], ['Shown on the screen when the fake call rings.', 'جعلی کال بجنے پر اسکرین پر یہ نام نظر آتا ہے۔'], ['Ring after', 'کال بجے گی'], ['Ring delay', 'گھنٹی میں تاخیر'], ['Now', 'ابھی'],
  ['The Fake Call button on Home starts the call straight away using these settings.', 'ہوم پر جعلی کال کا بٹن انہی ترتیبات کے مطابق کال فوراً شروع کر دیتا ہے۔'], ['Profile and settings', 'پروفائل اور ترتیبات'],
  ['Clear my place ratings', 'میری جگہوں کی ریٹنگ صاف کریں'], ['Clear ratings', 'ریٹنگ صاف کریں'], ['Clear your ratings?', 'اپنی ریٹنگ صاف کریں؟'], ['Your safety ratings will be removed from the shared map. Other people’s ratings stay.', 'آپ کی سیفٹی ریٹنگ مشترکہ نقشے سے ہٹا دی جائیں گی۔ دوسروں کی ریٹنگ برقرار رہیں گی۔'],
  ['Your ratings were cleared', 'آپ کی ریٹنگ صاف ہو گئیں'], ['Couldn’t clear ratings right now', 'ابھی ریٹنگ صاف نہیں ہو سکیں'], ['Saved.', 'محفوظ ہو گیا۔'],
  ['About and emergency numbers', 'تعارف اور ہنگامی نمبر'], ['About SafeHer', 'سیف ہر کے بارے میں'], ['SafeHer is a design prototype. Alerts, SMS codes, location sharing and calls are simulated and do not contact anyone.', 'سیف ہر ایک ڈیزائن پروٹوٹائپ ہے۔ الرٹ، SMS کوڈ، لوکیشن شیئرنگ اور کالیں فرضی ہیں اور کسی سے رابطہ نہیں کرتیں۔'],
  ['Log out', 'لاگ آؤٹ'], ['Log out and reset', 'لاگ آؤٹ اور ری سیٹ'], ['Log out and remove your contacts, ratings and settings from this browser?', 'لاگ آؤٹ کریں اور اس براؤزر سے اپنے رابطے، ریٹنگ اور ترتیبات ہٹا دیں؟'],
  // ---- confirmations, banners, errors
  ['Remove', 'ہٹائیں'], ['You are offline. SOS and your saved data still work on this device. Syncing resumes when you reconnect.', 'آپ آف لائن ہیں۔ SOS اور محفوظ ڈیٹا اس ڈیوائس پر کام کرتے رہیں گے۔ انٹرنیٹ واپس آنے پر ہم آہنگی دوبارہ شروع ہو جائے گی۔'],
  ['Your session expired. Please log in again.', 'آپ کا سیشن ختم ہو گیا۔ براہِ کرم دوبارہ لاگ اِن کریں۔'], ['Couldn’t save to the server', 'سرور پر محفوظ نہیں ہو سکا'], ['Couldn’t save to the shared map. You may need Contributor access.', 'مشترکہ نقشے پر محفوظ نہیں ہو سکا۔ آپ کو کنٹریبیوٹر رسائی درکار ہو سکتی ہے۔'],
  ['Something went wrong on the server', 'سرور پر کوئی مسئلہ پیش آ گیا'], ['I need help. Please check my live location.', 'مجھے مدد چاہیے۔ براہِ کرم میری لائیو لوکیشن دیکھیں۔'],
]

const COUNTRY: [string, string][] = [['Pakistan', 'پاکستان'], ['India', 'بھارت'], ['Afghanistan', 'افغانستان'], ['Bangladesh', 'بنگلہ دیش'], ['China', 'چین'], ['Iran', 'ایران'], ['Saudi Arabia', 'سعودی عرب'],
  ['United Arab Emirates', 'متحدہ عرب امارات'], ['Qatar', 'قطر'], ['Kuwait', 'کویت'], ['Oman', 'عمان'], ['Bahrain', 'بحرین'], ['Turkey', 'ترکی'], ['United Kingdom', 'برطانیہ'], ['United States', 'امریکہ'], ['Canada', 'کینیڈا'],
  ['Australia', 'آسٹریلیا'], ['Germany', 'جرمنی'], ['France', 'فرانس'], ['Italy', 'اٹلی'], ['Spain', 'ہسپانیہ'], ['Malaysia', 'ملائیشیا'], ['Singapore', 'سنگاپور'], ['Japan', 'جاپان'], ['South Korea', 'جنوبی کوریا'],
  ['Egypt', 'مصر'], ['Nigeria', 'نائجیریا'], ['South Africa', 'جنوبی افریقہ'], ['Sri Lanka', 'سری لنکا'], ['Nepal', 'نیپال'], ['Indonesia', 'انڈونیشیا'], ['Russia', 'روس'], ['Brazil', 'برازیل'], ['Mexico', 'میکسیکو']]
const MISC: [string, string][] = [['Missed arrival alert', 'پہنچنے کی اطلاع چھوٹ گئی'], ['Your Trusted Circle was alerted', 'آپ کے قابلِ اعتماد حلقے کو اطلاع دے دی گئی'], ['Start a new check-in', 'نیا چیک اِن شروع کریں'], ['Sharing saved', 'شیئرنگ محفوظ ہو گئی'], ['Review sharing', 'شیئرنگ دیکھیں'], ['How long will you be?', 'آپ کو کتنا وقت لگے گا؟'], ['15 min', '۱۵ منٹ'], ['30 min', '۳۰ منٹ'], ['1 hour', '۱ گھنٹہ'], ['2 hours', '۲ گھنٹے'], ['Safer', 'زیادہ محفوظ'], ['Mixed', 'ملا جلا'], ['Caution', 'احتیاط'], ['Pin number = rating', 'پن نمبر = درجہ بندی'], ['You can stop sharing any time from Sharing details.', 'آپ شیئرنگ کی تفصیلات سے کسی بھی وقت شیئرنگ روک سکتی ہیں۔'], ['get help instantly.', 'فوراً مدد حاصل کریں۔'], ['All', 'تمام'], ['Safe', 'محفوظ'], ['Caution', 'احتیاط'], ['Map', 'نقشہ'], ['Repeat', 'دہرائیں'], ['digits, e.g.', 'ہندسے، مثلاً'],
  ['Hold for 1 second', '1 سیکنڈ دبائے رکھیں'], ['with your live location', 'آپ کی لائیو لوکیشن کے ساتھ'], ['remaining', 'باقی'], ['Once', 'ایک بار']]
const cn = (n: string) => COUNTRY.find(c => c[0] === n)?.[1] ?? n
const DICT = new Map<string, string>(), LOWER = new Map<string, string>()
for (const [en, ur] of [...P, ...COUNTRY, ...MISC]) { DICT.set(en, ur); LOWER.set(en.toLowerCase(), ur) }

const toUrduDigits = (s: string) => s // digits stay Western (0-9), as in Pakistani phone and clock usage

type Rule = [RegExp, (m: RegExpMatchArray) => string]
const RULES: Rule[] = [
  [/^Sharing with (\d+)$/, m => `${m[1]} افراد کے ساتھ شیئر کیا جا رہا ہے`],
  [/^Sharing live with (\d+) (?:person|people)$/, m => `${m[1]} افراد کے ساتھ لائیو شیئرنگ`],
  [/^Added (\d+) contacts?\.$/, m => `${m[1]} رابطے شامل ہو گئے۔`],
  [/^Added (.+)\.$/, m => `${m[1]} شامل ہو گیا۔`],
  [/^Sharing with (.+)$/, m => `${m[1]} کے ساتھ شیئرنگ`],
  [/^Remove (.+)\?$/, m => `${m[1]} کو ہٹائیں؟`],
  [/^Remove (.+)$/, m => `${m[1]} کو ہٹائیں`],
  [/^(.+) will no longer be alerted or see your location\. You can add them again later\.$/, m => `${m[1]} کو اب اطلاع نہیں ملے گی اور وہ آپ کی لوکیشن نہیں دیکھ سکے گا۔ آپ انہیں بعد میں دوبارہ شامل کر سکتی ہیں۔`],
  [/^(.+) will be removed from your list\.$/, m => `${m[1] === 'This saved check-in' ? 'یہ محفوظ چیک اِن' : m[1]} آپ کی فہرست سے ہٹا دیا جائے گا۔`],
  [/^Check-in extended by (\d+) min$/, m => `چیک اِن میں ${m[1]} منٹ کا اضافہ ہو گیا`],
  [/^Additional (\d+) minutes$/, m => `مزید ${m[1]} منٹ`],
  [/^(\d+) h (\d+) min$/, m => `${m[1]} گھنٹے ${m[2]} منٹ`],
  [/^(\d+) h$/, m => `${m[1]} گھنٹہ`],
  [/^(\d+) min$/, m => `${m[1]} منٹ`],
  [/^(\d+) s$/, m => `${m[1]} سیکنڈ`],
  [/^(\d+)s$/, m => `${m[1]} سیکنڈ`],
  [/^(\d+) seconds?$/, m => `${m[1]} سیکنڈ`],
  [/^Hold for (\d+) seconds?$/, m => `${m[1]} سیکنڈ دبائے رکھیں`],
  [/^(\d+) stars?$/, m => `${m[1]} ستارے`],
  [/^(\d+) rated places?\. Tap a pin, search, or tap the map\.$/, m => `${m[1]} ریٹ شدہ جگہیں۔ پن دبائیں، تلاش کریں یا نقشے پر ٹیپ کریں۔`],
  [/^(\d+) ratings?$/, m => `${m[1]} ریٹنگ`],
  [/^Approximate location(?:: (.+))? \(city level, not exact\)$/, m => `اندازاً لوکیشن${m[1] ? ': ' + m[1] : ''} (شہر کی سطح، درست نہیں)`],
  [/^Located you \(about (\d+) m\)$/, m => `آپ کی لوکیشن مل گئی (تقریباً ${m[1]} میٹر)`],
  [/^Home: (.+)$/, m => `گھر: ${m[1]}`],
  [/^Are you safe\? Your circle is alerted in (.+) unless you confirm\.$/, m => `کیا آپ محفوظ ہیں؟ تصدیق نہ کرنے پر ${m[1]} میں آپ کے حلقے کو اطلاع دی جائے گی۔`],
  [/^Country: (.+?) (\+\d+)\. Change$/, m => `ملک: ${cn(m[1])} ${m[2]}۔ تبدیل کریں`],
  [/^(.+) numbers have (.+) digits\. You entered (\d+)\.$/, m => `${cn(m[1])} کے نمبر ${m[2].replace(' to ', ' سے ')} ہندسوں کے ہوتے ہیں۔ آپ نے ${m[3]} درج کیے۔`],
  [/^(.+) numbers have at most (\d+) digits\.$/, m => `${cn(m[1])} کے نمبر زیادہ سے زیادہ ${m[2]} ہندسوں کے ہوتے ہیں۔`],
  [/^That doesn’t look like a (.+) mobile number\.$/, m => `یہ ${cn(m[1])} کا موبائل نمبر نہیں لگتا۔`],
  [/^(.+): (\d+(?:-\d+)?) digits?,? e\.g\. (.+)$/, m => `${cn(m[1])}: ${m[2]} ہندسے، مثلاً ${m[3]}`],
  [/^Resend code in (\d+)s$/, m => `کوڈ دوبارہ بھیجنے میں ${m[1]} سیکنڈ`],
  [/^Repeat · (.+)$/, m => `دہرائیں · ${m[1].replace(/Once/g, 'ایک بار').replace(/Every day/g, 'ہر روز').replace(/Mon/g, 'پیر').replace(/Tue/g, 'منگل').replace(/Wed/g, 'بدھ').replace(/Thu/g, 'جمعرات').replace(/Fri/g, 'جمعہ').replace(/Sat/g, 'ہفتہ').replace(/Sun/g, 'اتوار')}`],
  [/^Digit (\d+)$/, m => `ہندسہ ${m[1]}`],
  [/^(.+) · you gave (\d+)$/, m => `${m[1]} · آپ نے ${m[2]} دیے`],
]

export function translate(s: string): string {
  const core = s.trim()
  if (!core) return s
  const lead = s.slice(0, s.indexOf(core)), tail = s.slice(s.indexOf(core) + core.length)
  const hit = DICT.get(core) ?? DICT.get(core.replace(/\s+/g, ' ')) ?? LOWER.get(core.toLowerCase())
  if (hit) return lead + hit + tail
  for (const [re, f] of RULES) { const m = core.match(re); if (m) return lead + toUrduDigits(f(m)) + tail }
  return s
}

// ---- DOM layer -----------------------------------------------------------------------------------------------
const textRec = new WeakMap<Text, { en: string; out: string }>()
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const
const attrRec = new WeakMap<Element, Record<string, { en: string; out: string }>>()
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT'])
const skipEl = (el: Element | null) => !!el && (SKIP.has(el.tagName) || !!el.closest('.leaflet-tile-pane,.leaflet-marker-pane,[data-no-i18n]'))

function doText(n: Text) {
  if (skipEl(n.parentElement)) return
  const cur = n.nodeValue ?? '', rec = textRec.get(n)
  const en = rec && cur === rec.out ? rec.en : cur
  const out = lang === 'ur' ? translate(en) : en
  if (out !== cur) n.nodeValue = out
  textRec.set(n, { en, out })
}
function doAttrs(el: Element) {
  if (el.closest('.leaflet-tile-pane,.leaflet-marker-pane,[data-no-i18n]')) return
  let rec = attrRec.get(el)
  for (const a of ATTRS) {
    const cur = el.getAttribute(a)
    if (cur === null) continue
    const r = rec?.[a]
    const en = r && cur === r.out ? r.en : cur
    const out = lang === 'ur' ? translate(en) : en
    if (out !== cur) el.setAttribute(a, out)
    if (!rec) { rec = {}; attrRec.set(el, rec) }
    rec[a] = { en, out }
  }
}
function walk(root: Node) {
  if (root.nodeType === 3) { doText(root as Text); return }
  if (root.nodeType !== 1) return
  const el = root as Element
  if (skipEl(el)) return
  doAttrs(el)
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
  let n = tw.nextNode()
  while (n) { if (n.nodeType === 3) doText(n as Text); else doAttrs(n as Element); n = tw.nextNode() }
}
function applyDoc() {
  const h = document.documentElement
  h.lang = lang === 'ur' ? 'ur' : 'en'
  h.dir = lang === 'ur' ? 'rtl' : 'ltr'
}
export function initI18n() {
  applyDoc()
  walk(document.body)
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target as Text)
      else if (m.type === 'attributes') doAttrs(m.target as Element)
      else m.addedNodes.forEach(walk)
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] })
}
