// Booking data for every boat page (AR + EN). Source: the prices on Orca/boats/*.html
// and blog-src/FACTS.md (Nov 2026). build.mjs turns this into the booking box on each page.
//
// Trip pricing (weekday price p; weekend price w, or weekend surcharge wPlus):
//   { p }                         flat price for the trip
//   { p, incl, extra }            p covers `incl` guests, +extra per guest after that (up to max)
//   { tiers: [[upTo, p, w?]] }    price by group size
//   { perPerson: true, p }        p for every guest
//   { hourly: true, p, minH, maxH, half?, first? }  p per hour; half = price of a lone half hour;
//                                 first = price of the first hour when it differs
//   { quote: true }               priced on request (shown, not added to the total)
//   plus: n                       added on top of the chosen price (Abu Tair = Bayada + n)
//   pkgs: [{ id, name, desc, ...pricing }]   the guest also picks a package; the package carries the pricing
// Add-ons: { id, name, icon, p, unit: 'trip'|'person'|'hour', minQty, maxQty, group (pick one of a group),
//            only: [trip groups or trip ids] }
// Amenities: keys of AMENITIES below. Only what the boat's page says it has.

export const T = (ar, en) => ({ ar, en });

export const AMENITIES = {
  ac: { icon: 'snow', name: T('تكييف', 'Air conditioning') },
  salon: { icon: 'sofa', name: T('صالون داخلي', 'Indoor salon') },
  bedroom: { icon: 'bed', name: T('غرفة نوم', 'Bedroom') },
  bedroom2: { icon: 'bed', name: T('غرفتا نوم', 'Two bedrooms') },
  kitchen: { icon: 'kitchen', name: T('مطبخ', 'Kitchen') },
  toilet: { icon: 'toilet', name: T('دورة مياه', 'Restroom') },
  shower: { icon: 'shower', name: T('مروش ماء عذب', 'Freshwater shower') },
  sound: { icon: 'speaker', name: T('نظام صوت', 'Sound system') },
  tv: { icon: 'tv', name: T('شاشة عرض', 'TV screen') },
  cinema: { icon: 'film', name: T('سينما وبروجكتر', 'Cinema projector') },
  sundeck: { icon: 'sun', name: T('منطقة تشميس', 'Sun deck') },
  shade: { icon: 'umbrella', name: T('مظلة', 'Sun canopy') },
  seating: { icon: 'seat', name: T('جلسات مريحة', 'Comfortable seating') },
  ladder: { icon: 'ladder', name: T('سلم سباحة', 'Swim ladder') },
  lifejacket: { icon: 'vest', name: T('سترات نجاة', 'Life jackets') },
  fishing: { icon: 'fish', name: T('أدوات صيد', 'Fishing gear') },
  ice: { icon: 'cooler', name: T('ثلج وماء', 'Ice and water') },
  toys: { icon: 'waves', name: T('ألعاب مائية', 'Water toys') },
  sup: { icon: 'sup', name: T('بورد تجديف', 'Paddle board') },
  kayak: { icon: 'kayak', name: T('كاياك', 'Kayak') },
  slide: { icon: 'slide', name: T('زحليقة مائية', 'Water slide') },
  lights: { icon: 'bulb', name: T('إضاءة ليلية', 'Night lighting') },
  generator: { icon: 'bolt', name: T('مولد كهرباء', 'Generator') },
  curtains: { icon: 'curtain', name: T('ستائر خصوصية', 'Privacy curtains') },
  decks2: { icon: 'layers', name: T('طابقان', 'Two decks') },
  decks3: { icon: 'layers', name: T('ثلاثة طوابق', 'Three decks') },
  slush: { icon: 'cup', name: T('مكينة سلاش', 'Slush machine') },
  coffee: { icon: 'coffee', name: T('قهوة وشاي', 'Coffee and tea') },
  engines: { icon: 'gauge', name: T('محركان', 'Twin engines') },
  jet: { icon: 'gauge', name: T('محرك جت 420 حصان', '420 hp jet engine') },
  privacy: { icon: 'shield', name: T('خصوصية عائلية', 'Family privacy') },
};

// Amenities that also get a tile next to "guests" and "captain" at the top of the page.
export const TILE_AMENITIES = ['bedroom2', 'bedroom', 'salon', 'toilet', 'ac', 'decks3', 'decks2', 'kitchen'];

// ------------------------------------------------------------- shared pieces
const N = {
  bayada: T('رحلة جزيرة بياضة', 'Bayada Island trip'),
  khor: T('رحلة خور سعود', 'Khor Saud trip'),
  bayadaKhor: T('بياضة أو خور سعود', 'Bayada or Khor Saud'),
  abuTair: T('رحلة جزيرة أبو طير', 'Abu Tair Island trip'),
  creek: T('جولة الخور (شرم أبحر)', 'Obhur creek cruise'),
  fishing: (h) => T(`رحلة صيد ${h} ${h === 10 ? 'ساعات' : h > 10 ? 'ساعة' : 'ساعات'}`, `${h}-hour fishing trip`),
};
const D6 = T('6 ساعات', '6 hours');
const hoursLabel = (h) => T(`${h} ${h > 10 ? 'ساعة' : 'ساعات'}`, `${h} hours`);

const decor = (p, from = false) => ({ id: 'decor', icon: 'balloon', name: T('التزيين', 'Decoration'), desc: from ? T('السعر يبدأ من هذا المبلغ حسب التنسيق', 'Starting price depending on setup') : T('أعياد الميلاد والمناسبات', 'Birthdays and occasions'), p, ...(from ? { from: true } : {}) });
const standardAddons = (decorP = 380, decorFrom = false) => [
  { id: 'cake', icon: 'cake', name: T('إضافة كيك', 'Add cake'), p: 60, unit: 'person' },
  { id: 'dinner', icon: 'food', name: T('إضافة عشاء', 'Add dinner'), p: 60, unit: 'person' },
  decor(decorP, decorFrom),
  { id: 'drinks', icon: 'coffee', name: T('إضافة مشروبات', 'Add drinks'), p: 25, unit: 'person' },
  { id: 'flowers', icon: 'flower', name: T('إضافة ورود طبيعية في التزيين', 'Natural flowers in decoration'), p: 150 },
  { id: 'bouquet', icon: 'flower', name: T('إضافة باقة ورد', 'Flower bouquet'), p: 150 },
];
const tow = { id: 'tow', icon: 'donut', name: T('لعبة السحب المائية', 'Towable ride'), desc: T('دونات أو تيوب حسب حالة البحر', 'Donut or tube, sea permitting'), p: 200 };
const extraHours = (p, only) => ({ id: 'hours', icon: 'clock', name: T('ساعات إضافية', 'Extra hours'), desc: T('بحد أدنى ساعتين', 'Minimum 2 hours'), p, unit: 'hour', minQty: 2, maxQty: 6, only });
const vipPkgs = (only) => [
  { id: 'vip', group: 'pkg', icon: 'star', name: T('باقة المميز VIP', 'VIP package'), desc: T('ألعاب سحب في بياضة وطعم صيد طبيعي', 'Towable rides at Bayada and natural fishing bait'), p: 300, only },
  { id: 'vvip', group: 'pkg', icon: 'crown', name: T('باقة مميز بلس VVIP', 'VVIP package'), desc: T('VIP + مشروبات باردة ومأكولات خفيفة وعدة صيد وتصوير GoPro', 'VIP + cold drinks, snacks, fishing kit and GoPro filming'), p: 350, only },
];

const creek = (p, half, extra = {}) => ({ id: 'creek', group: 'creek', icon: 'anchor', name: N.creek, hourly: true, p, half, minH: half ? 0.5 : 1, maxH: 6, noGuests: true, ...extra });

// The seven series, Bahr, Al-Noor Al-Azraq, Shaheen and Qimat Al-Fawz share one price sheet.
function smallBoat(island, fish) {
  const g = { incl: 6, extra: 100 };
  return {
    cap: 9,
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayada, dur: D6, p: island, ...g },
      { id: 'khor-saud', group: 'island', icon: 'island', name: N.khor, dur: D6, p: island, ...g },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: island + 300, ...g },
      ...[6, 8, 10, 12].map((h, i) => ({ id: `fishing-${h}`, group: 'fishing', icon: 'fish', name: N.fishing(h), dur: hoursLabel(h), desc: T('تشمل الأدوات والثلج والماء', 'Gear, ice and water included'), p: fish + 200 * i, ...g })),
      creek(350, 180),
    ],
    addons: [],
    deposit: T('العربون 300 ريال والباقي يوم الرحلة', '300 SAR deposit, the rest on the day'),
  };
}

// Southern Jeddah fishing boats.
function southBoat(abuTair) {
  const g = { incl: 6, extra: 100 };
  const trips = [8, 10, 12].map((h, i) => ({ id: `fishing-${h}`, group: 'fishing', icon: 'fish', name: N.fishing(h), dur: hoursLabel(h), p: [1180, 1280, 1480][i], w: [1280, 1380, 1580][i], ...g }));
  if (abuTair) trips.push({ id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: hoursLabel(8), p: 1580, ...g });
  return {
    cap: 8, minGuests: 2,
    marina: T('مراسي جنوب جدة (البضيع، السروم، الشعيبة، الطفية)', 'South Jeddah marinas (Al-Budai, Al-Sarum, Al-Shuaiba, Al-Tufaiya)'),
    trips,
    addons: [],
    amenities: ['toilet', 'fishing', 'lifejacket'],
    deposit: T('العربون 300 ريال (8 و10 ساعات) و400 ريال (12 ساعة)', 'Deposit 300 SAR (8 and 10 hours), 400 SAR (12 hours)'),
  };
}

// Big yachts priced by the hour: islands 6 hours minimum, Abu Tair = Bayada + abuPlus.
function hourlyYacht({ rate, islandCap, creekCap, abuPlus, creekMin = 1, decorP }) {
  const isl = { hourly: true, p: rate, minH: 6, maxH: 12, max: islandCap };
  return {
    cap: creekCap,
    capNote: creekCap !== islandCap ? T(`${creekCap} في الخور · ${islandCap} للجزر`, `${creekCap} creek · ${islandCap} islands`) : null,
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayada, dur: T('6 ساعات كحد أدنى', '6 hours minimum'), ...isl },
      { id: 'khor-saud', group: 'island', icon: 'island', name: N.khor, dur: T('6 ساعات كحد أدنى', '6 hours minimum'), ...isl },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: T('6 ساعات كحد أدنى', '6 hours minimum'), ...isl, plus: abuPlus },
      { ...creek(rate, null, { minH: creekMin, max: creekCap }), noGuests: false },
    ],
    addons: standardAddons(decorP, true),
    deposit: T('العربون 50% من قيمة الرحلة (جولات الخور تُدفع كاملة)', '50% deposit (creek cruises are paid in full)'),
  };
}

// ------------------------------------------------------------------ boats
export const BOATS = {
  barbaros: {
    cap: 11, captain: T('فلبيني', 'Filipino'),
    amenities: ['toilet', 'shower', 'slide', 'kayak', 'sundeck', 'toys', 'slush', 'cinema', 'coffee', 'privacy', 'lifejacket'],
    trips: [
      {
        id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, max: 11,
        pkgs: [
          { id: 'regular', name: T('الباقة العادية', 'Regular package'), desc: T('مشروبات وسلاش ومنشفة ونظارة غوص وزحليقة وكرسي معلق وسرير تشميس', 'Drinks, slush, towel, goggles, slide, hanging chair and floating sunbed'), tiers: [[6, 1980], [9, 2480], [11, 2980]] },
          { id: 'vip', name: T('باقة VIP', 'VIP package'), desc: T('كابتن وعاملة فلبينية، هدايا للضيوف، برجر مشوي، كاياك، ولعبة كبيرة مجاناً (حتى 10 أشخاص)', 'Filipino captain and hostess, guest gifts, grilled burgers, kayak and one big toy free (up to 10 guests)'), tiers: [[6, 2980], [8, 3480], [10, 3980]], max: 10 },
        ],
      },
      {
        id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, max: 11, plus: 300,
        pkgs: [
          { id: 'regular', name: T('الباقة العادية', 'Regular package'), desc: T('نفس باقة بياضة + 300 ريال', 'Same as Bayada + 300 SAR'), tiers: [[6, 1980], [9, 2480], [11, 2980]] },
          { id: 'vip', name: T('باقة VIP', 'VIP package'), desc: T('نفس باقة VIP في بياضة + 300 ريال (حتى 10 أشخاص)', 'Same as the Bayada VIP + 300 SAR (up to 10 guests)'), tiers: [[6, 2980], [8, 3480], [10, 3980]], max: 10 },
        ],
      },
      { ...creek(580, null), desc: T('متاحة على مدار 24 ساعة، مع قهوة وشاي مجاناً', 'Available 24 hours, free coffee and tea'), noGuests: false },
    ],
    addons: [
      extraHours(300, ['island']),
      { id: 'big-toy', icon: 'toy', name: T('لعبة كبيرة إضافية', 'Extra big water toy'), desc: T('خيمة عائمة أو ملعب طائرة مائي أو ترامبولين', 'Floating tent, water volleyball or trampoline'), p: 500, only: ['island'] },
      { ...tow, only: ['island'] },
      { id: 'sandwich', group: 'dinner', icon: 'food', name: T('ساندويتشات باردة', 'Cold sandwiches'), desc: T('من كافيه أرتشي', 'From Artche Cafe'), p: 60, unit: 'person', only: ['creek'] },
      { id: 'burger', group: 'dinner', icon: 'food', name: T('برجر مشوي في القارب', 'Burgers grilled on board'), desc: T('لحم أو دجاج', 'Beef or chicken'), p: 60, unit: 'person', only: ['creek'] },
      { id: 'sushi', group: 'dinner', icon: 'food', name: T('سوشي', 'Sushi'), desc: T('من مطعم ماكي', 'From Maki restaurant'), p: 120, unit: 'person', only: ['creek'] },
      { id: 'choc', icon: 'gift', name: T('شوكولاته بوكودور', 'Bocodor chocolates'), p: 120, only: ['creek'] },
      { id: 'dew', icon: 'gift', name: T('حلى ديو DEW', 'DEW dessert'), p: 200, only: ['creek'] },
    ],
    notes: [T('السينما مجانية للحفلات فوق ساعتين مع الفشار', 'Cinema is free for parties over 2 hours, with popcorn')],
    deposit: T('التأكيد النهائي قبل الرحلة بـ 24 ساعة حسب الطقس', 'Final confirmation 24 hours before, weather permitting'),
  },

  mori: {
    cap: 18,
    amenities: ['decks2', 'bedroom2', 'salon', 'kitchen', 'tv', 'shade', 'ladder', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, p: 6980, incl: 10, extra: 150 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: 7480, incl: 10, extra: 150 },
      creek(980, null),
    ],
    addons: [],
  },

  'al-jawhari': {
    cap: 11,
    amenities: ['salon', 'bedroom', 'kitchen', 'toilet', 'shower', 'sundeck', 'shade', 'ladder', 'engines', 'sup', 'toys', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, desc: T('سعر واحد حتى 11 شخصاً', 'One price for up to 11 guests'), p: 2480 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, desc: T('سعر واحد حتى 11 شخصاً', 'One price for up to 11 guests'), p: 2780 },
      creek(580, null),
    ],
    addons: [{ ...tow, only: ['island'] }],
  },

  'qimat-al-fawz': {
    ...smallBoat(1480, 1580),
    marina: T('مرسى البحر الأحمر', 'Red Sea Marina'),
    amenities: ['toilet', 'shower', 'curtains', 'sound', 'shade', 'fishing', 'ice', 'lifejacket'],
  },

  nardo: {
    cap: 14,
    amenities: ['ac', 'salon', 'sundeck', 'ladder', 'seating', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, tiers: [[7, 3680, 3980], [14, 3980, 4280]] },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, tiers: [[7, 3980, 4280], [14, 4280, 4580]] },
      creek(580, null, { first: 680, desc: T('الساعة الأولى 680 وكل ساعة بعدها 580', 'First hour 680, then 580 an hour') }),
    ],
    addons: [
      { id: 'nine', group: 'time', icon: 'clock', name: T('تمديد الرحلة إلى 9 ساعات', 'Extend to 9 hours'), desc: T('3 ساعات إضافية وغروب الشمس', '3 more hours and the sunset'), p: 700, only: ['island'] },
      { ...extraHours(300, ['island']), group: 'time' },
      { id: 'fish-hours', icon: 'fish', name: T('ساعات صيد إضافية', 'Extra fishing hours'), desc: T('تُضاف على رحلة بياضة', 'Added to the Bayada trip'), p: 300, unit: 'hour', minQty: 1, maxQty: 6, only: ['island'] },
    ],
  },

  atlas: {
    cap: 11,
    amenities: ['toilet', 'seating', 'shade', 'engines', 'lights', 'sup', 'toys', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, tiers: [[6, 1880, 2080], [11, 2080, 2280]] },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, tiers: [[6, 2180, 2380], [11, 2380, 2580]] },
      creek(480, null),
    ],
    addons: [
      { ...tow, only: ['island'] },
      { id: 'scooter', icon: 'scooter', name: T('سكوتر مائي', 'Sea scooter'), desc: T('للغطس واستكشاف الشعاب', 'For snorkelling over the reef'), p: 380, only: ['island'] },
    ],
  },

  tam: {
    cap: 10,
    amenities: ['ac', 'generator', 'bedroom', 'seating', 'shade', 'ladder', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, tiers: [[6, 1880, 2080], [10, 2280, 2480]] },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, tiers: [[6, 2080, 2280], [10, 2480, 2680]] },
      { id: 'fishing', group: 'fishing', icon: 'fish', name: T('رحلة صيد (2 إلى 4 أشخاص)', 'Fishing trip (2 to 4 guests)'), desc: T('تسعيرة خاصة بالتنسيق المباشر', 'Priced on request'), quote: true, max: 4 },
      creek(580, null),
    ],
    addons: [
      { id: 'nine', group: 'time', icon: 'clock', name: T('تمديد الرحلة إلى 9 ساعات', 'Extend to 9 hours'), desc: T('3 ساعات إضافية وغروب الشمس', '3 more hours and the sunset'), p: 500, only: ['island'] },
      { ...extraHours(300, ['island']), group: 'time' },
    ],
  },

  'jood-007': {
    cap: 11,
    amenities: ['bedroom', 'kitchen', 'seating', 'shade', 'engines', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, tiers: [[6, 1880, 2080], [11, 2080, 2280]] },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, tiers: [[6, 2180, 2380], [11, 2380, 2580]] },
      creek(480, null),
    ],
    addons: [{ ...tow, only: ['island'] }],
  },

  'baby-ambassador': {
    cap: 11,
    amenities: ['ac', 'salon', 'bedroom', 'kitchen', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, p: 2980, w: 3280, incl: 6, extra: 100 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: 3280, w: 3580, incl: 6, extra: 100 },
      { id: 'trolling', group: 'fishing', icon: 'fish', name: T('صيد ترولنق', 'Trolling fishing'), dur: D6, p: 3180, w: 3480 },
      creek(980, 696),
    ],
    addons: [],
    deposit: T('العربون 700 ريال وسط الأسبوع و1,000 ريال الويكند', 'Deposit 700 SAR on weekdays, 1,000 SAR on weekends'),
  },

  'baby-orax-40': {
    cap: 10,
    amenities: ['salon', 'shower', 'seating', 'sound', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, p: 4080 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: 4380 },
      creek(1050, 700),
    ],
    addons: [],
  },

  Beneteau: {
    cap: 12,
    amenities: ['ac', 'salon', 'bedroom', 'seating', 'sound', 'lights', 'engines', 'lifejacket'],
    trips: [
      ...[['bayada', N.bayadaKhor, 0], ['abu-tair', N.abuTair, 300]].map(([id, name, plus]) => ({
        id, group: 'island', icon: 'island', name, dur: D6, incl: 6, extra: 100,
        pkgs: [
          { id: 'regular', name: T('الباقة العادية', 'Regular'), desc: T('فرشة تشميس + ماء + ثلج + حافظة عصيرات', 'Sun mat, water, ice and a drinks cooler'), p: 1980 + plus, w: 2180 + plus, incl: 6, extra: 100 },
          { id: 'silver', name: T('الباقة الفضية', 'Silver'), desc: T('العادية + ألعاب سحب (دونات) + عصيرات', 'Regular + donut rides and juices'), p: 2180 + plus, w: 2380 + plus, incl: 6, extra: 100 },
          { id: 'gold', name: T('الباقة الذهبية', 'Gold'), desc: T('الفضية + بوكس فواكه + موهيتو بارد', 'Silver + fruit box and cold mojito'), p: 2480 + plus, w: 2680 + plus, incl: 6, extra: 100 },
          { id: 'vip', name: T('باقة الاسبيشل VIP', 'Special VIP'), desc: T('الذهبية + فطائر طازجة', 'Gold + fresh pastries'), p: 2680 + plus, w: 2880 + plus, incl: 6, extra: 100 },
        ],
      })),
      ...[6, 8, 10, 12].map((h, i) => ({ id: `fishing-${h}`, group: 'fishing', icon: 'fish', name: N.fishing(h), dur: hoursLabel(h), desc: T('تشمل الأدوات والثلج والماء', 'Gear, ice and water included'), p: [1480, 1780, 1980, 2180][i] })),
      creek(450, 250),
    ],
    addons: [],
  },

  'speed-al-jawhari': {
    amenities: ['seating', 'shade', 'lifejacket'],
    trips: [creek(480, null)],
    addons: [],
  },

  'al-ameed': {
    cap: 11,
    amenities: ['seating', 'fishing', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, p: 1480, w: 1780, incl: 6, extra: 100 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: 1780, w: 2080, incl: 6, extra: 100 },
      { id: 'fishing', group: 'fishing', icon: 'fish', name: T('رحلة صيد', 'Fishing trip'), dur: T('10 إلى 12 ساعة', '10 to 12 hours'), desc: T('تجهيزات صيد كاملة', 'Full fishing kit'), p: 1780, w: 2080 },
      { id: 'mix', group: 'island', icon: 'island', name: T('رحلة مكس (بياضة + صيد)', 'Mix trip (Bayada + fishing)'), dur: D6, p: 1950, w: 2250, incl: 6, extra: 100 },
      creek(380, 250, { maxH: 2 }),
    ],
    addons: [...vipPkgs(['island', 'fishing']), extraHours(150, ['island', 'fishing'])],
  },

  'norseen-large': {
    cap: 14,
    amenities: ['seating', 'fishing', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, p: 1780, w: 1980, incl: 7, extra: 100 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: 2080, w: 2280, incl: 7, extra: 100 },
      ...[8, 10, 12].map((h, i) => ({ id: `fishing-${h}`, group: 'fishing', icon: 'fish', name: N.fishing(h), dur: hoursLabel(h), p: 2080 + 200 * i, w: 2280 + 200 * i, incl: 7, extra: 100 })),
      creek(480, 250, { maxH: 2 }),
    ],
    addons: vipPkgs(['island', 'fishing']),
  },

  'large-yacht': {
    cap: 30,
    amenities: ['salon', 'seating', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: T('ساعتان كحد أدنى', '2 hours minimum'), hourly: true, p: 1980, w: 2180, minH: 2, maxH: 12 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: T('ساعتان كحد أدنى', '2 hours minimum'), hourly: true, p: 2280, w: 2480, minH: 2, maxH: 12 },
      { ...creek(2000, null, { w: 2200, minH: 2, dur: T('ساعتان كحد أدنى', '2 hours minimum') }), noGuests: false },
    ],
    addons: [
      ...standardAddons(1700, true),
      { id: 'special', icon: 'cake', name: T('طلبات خاصة', 'Special requests'), desc: T('تزيين، كيك، بوفيه', 'Decoration, cake, buffet'), quote: true },
    ],
  },

  aqua: {
    cap: 70, capNote: T('70 في الخور · 25 لبياضة', '70 creek · 25 Bayada'),
    amenities: ['decks3', 'salon', 'tv', 'lights', 'sundeck', 'lifejacket'],
    trips: [
      { ...creek(6500, null, { minH: 3, max: 70 }), noGuests: false },
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, desc: T('حتى 25 شخصاً', 'Up to 25 guests'), p: 29980, max: 25 },
    ],
    addons: standardAddons(5000, true),
    deposit: T('العربون 50% من قيمة الرحلة', '50% deposit'),
  },

  'fares-777': {
    cap: 11,
    amenities: ['seating', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayada, dur: D6, p: 2580, w: 2780, incl: 6, extra: 100 },
      { id: 'khor-saud', group: 'island', icon: 'island', name: N.khor, dur: D6, p: 2580, w: 2780, incl: 6, extra: 100 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: 2880, w: 3080, incl: 6, extra: 100 },
      creek(680, 350),
    ],
    addons: [{ id: 'jetski', icon: 'jetski', name: T('جت سكي', 'Jet ski'), desc: T('في رحلات خور سعود', 'On Khor Saud trips'), p: 500, only: ['khor-saud'] }],
    deposit: T('العربون 50% من قيمة الرحلة (جولات الخور تُدفع كاملة)', '50% deposit (creek cruises are paid in full)'),
  },

  'my-lady': {
    cap: 11,
    amenities: ['seating', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayadaKhor, dur: D6, desc: T('حتى 11 ضيفاً، نفس السعر في الويكند', 'Up to 11 guests, same price on weekends'), p: 2480 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, desc: T('حتى 11 ضيفاً، نفس السعر في الويكند', 'Up to 11 guests, same price on weekends'), p: 2780 },
      creek(580, 300),
    ],
    addons: [],
    deposit: T('العربون 50% من قيمة الرحلة (جولات الخور تُدفع كاملة)', '50% deposit (creek cruises are paid in full)'),
  },

  'asr-al-bihar': { ...hourlyYacht({ rate: 1880, islandCap: 14, creekCap: 14, abuPlus: 1000, decorP: 1400 }), amenities: ['lifejacket'] },
  casa: { ...hourlyYacht({ rate: 2000, islandCap: 18, creekCap: 30, abuPlus: 2000, decorP: 1700 }), amenities: ['lifejacket'] },
  dolphin: { ...hourlyYacht({ rate: 3700, islandCap: 28, creekCap: 70, abuPlus: 2000, creekMin: 2, decorP: 5000 }), amenities: ['lifejacket'] },
  'sea-ray': { ...hourlyYacht({ rate: 2800, islandCap: 17, creekCap: 17, abuPlus: 1500, decorP: 1700 }), amenities: ['lifejacket'] },

  'hyper-elite': {
    cap: 170,
    amenities: ['lifejacket'],
    trips: [{ ...creek(6900, null, { desc: T('للمناسبات والحفلات الكبيرة', 'For big events and parties') }), noGuests: false }],
    addons: standardAddons(5000, true),
    deposit: T('جولات الخور تُدفع كاملة عند الحجز', 'Creek cruises are paid in full'),
  },

  'orca-7': {
    cap: 10,
    amenities: ['seating', 'shade', 'engines', 'fishing', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayada, dur: D6, p: 1780, wPlus: 200, incl: 6, extra: 100 },
      { id: 'khor-saud', group: 'island', icon: 'island', name: N.khor, dur: D6, p: 1780, wPlus: 200, incl: 6, extra: 100 },
      { id: 'abu-tair', group: 'island', icon: 'island', name: N.abuTair, dur: D6, p: 2080, wPlus: 200, incl: 6, extra: 100 },
      { id: 'fishing-6', group: 'fishing', icon: 'fish', name: T('رحلة صيد', 'Fishing trip'), dur: D6, p: 1880, incl: 6, extra: 100 },
      { id: 'sport-fishing', group: 'fishing', icon: 'fish', name: T('صيد رياضي', 'Sport fishing'), dur: D6, desc: T('حتى 6 أشخاص', 'Up to 6 guests'), p: 1980, max: 6 },
      creek(396, 246),
    ],
    addons: [
      extraHours(180, ['island', 'fishing']),
      { id: 'swim', icon: 'swim', name: T('إضافة السباحة', 'Swimming stop'), desc: T('في رحلات الصيد', 'On fishing trips'), p: 280, only: ['fishing'] },
    ],
  },

  lazurdi: {
    cap: 6,
    amenities: ['jet', 'shade', 'sound', 'seating', 'ladder', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayada, dur: D6, p: 1780, wPlus: 200 },
      { id: 'khor-saud', group: 'island', icon: 'island', name: N.khor, dur: D6, p: 1780, wPlus: 200 },
      creek(580, null),
    ],
    addons: [],
  },

  'yamaha-jet': {
    cap: 6,
    amenities: ['shade', 'seating', 'ladder', 'lifejacket'],
    trips: [
      { id: 'bayada', group: 'island', icon: 'island', name: N.bayada, dur: D6, p: 2480, wPlus: 200 },
      { id: 'khor-saud', group: 'island', icon: 'island', name: N.khor, dur: D6, p: 1980, wPlus: 200 },
      creek(780, null, { w: 880 }),
    ],
    addons: [],
  },

  'seven-1': { ...smallBoat(1280, 1380), amenities: ['toys', 'kayak', 'fishing', 'ice', 'lifejacket'] },
  'seven-2': { ...smallBoat(1280, 1380), amenities: ['fishing', 'ice', 'lifejacket'] },
  'seven-3': { ...smallBoat(1280, 1380), amenities: ['fishing', 'ice', 'lifejacket'] },
  bahr: { ...smallBoat(1280, 1380), amenities: ['fishing', 'ice', 'lifejacket'] },
  'al-noor-al-azraq': { ...smallBoat(1280, 1380), amenities: ['fishing', 'ice', 'lifejacket'] },
  shaheen: { ...smallBoat(1480, 1580), amenities: ['fishing', 'ice', 'lifejacket'] },

  'bin-shuraiq': southBoat(false),
  'ghazal-obhur': southBoat(false),
  jaguar: southBoat(true),
  'shawq-al-layl': southBoat(true),

  'individual-trips': {
    seats: true, maxGuests: 10,
    amenities: ['fishing', 'ice', 'lifejacket'],
    trips: [
      { id: 'shared-bayada', group: 'island', icon: 'island', name: T('مقعد في رحلة بياضة المشتركة', 'Seat on the shared Bayada trip') },
      { id: 'shared-fishing', group: 'fishing', icon: 'fish', name: T('مقعد في رحلة الصيد المشتركة', 'Seat on the shared fishing trip') },
    ].map((t) => ({
      ...t,
      pkgs: [
        { id: 'eco', name: T('الباقة الاقتصادية', 'Economy'), desc: T('أدوات الصيد الأساسية والثلج والوقود', 'Basic fishing gear, ice and fuel'), perPerson: true, p: 250 },
        { id: 'vip', name: T('الباقة المميزة VIP', 'VIP'), desc: T('ألعاب بياضة + الطعم الطبيعي للصيد', 'Bayada games + natural bait'), perPerson: true, p: 280 },
        { id: 'vvip', name: T('الباقة الفاخرة VVIP', 'VVIP'), desc: T('VIP + مشروبات ومأكولات خفيفة وعدة صيد احترافية وتصوير GoPro', 'VIP + drinks, snacks, pro fishing kit and GoPro filming'), perPerson: true, p: 320 },
      ],
    })),
    addons: [],
  },
};

// Shown when a boat has no deposit note of its own.
export const DEFAULT_DEPOSIT = T('العربون بعد تأكيد موعد الرحلة، والباقي يوم الرحلة', 'Deposit after the date is confirmed, the rest on the day');

// Append the standard party add-ons to every private boat except the 7 luxury yachts
// (which already carry their own starting decoration price).
const LUXURY_YACHTS = new Set(['large-yacht', 'aqua', 'asr-al-bihar', 'dolphin', 'casa', 'hyper-elite', 'sea-ray', 'individual-trips']);
for (const [slug, boat] of Object.entries(BOATS)) {
  if (LUXURY_YACHTS.has(slug)) continue;
  const extras = slug === 'barbaros'
    ? standardAddons(380, false).filter((a) => a.id !== 'dinner')
    : standardAddons(380, false);
  boat.addons = [...(boat.addons || []), ...extras];
}

// Party or private occasion: same hours, prices and add-ons as the boat's creek cruise (boats without
// a creek cruise have no price for it). Choosing it opens the party questions in the booking box.
for (const boat of Object.values(BOATS)) {
  const i = boat.trips.findIndex((t) => t.id === 'creek');
  if (i < 0) continue;
  boat.trips.splice(i + 1, 0, { ...boat.trips[i], id: 'party', icon: 'balloon', name: T('حفلة أو مناسبة خاصة', 'Party or private occasion') });
}
// Barbaros sells dinner by dish, so its special-request dinner is a card of its own.
BOATS.barbaros.addons.splice(BOATS.barbaros.addons.findIndex((a) => a.id === 'sushi') + 1, 0,
  { id: 'dinner-special', group: 'dinner', icon: 'food', name: T('عشاء بطلب خاص', 'Special-request dinner'), desc: T('الإدارة تحدد التكلفة', 'Management sets the cost'), quote: true, only: ['party'] });
