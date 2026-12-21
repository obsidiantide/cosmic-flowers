import type { Lang } from '../i18n'

export type L = Record<Lang, string>

export type Collection = {
  id: string
  name: L
  icon: 'galaxy' | 'zodiac' | 'cake' | 'heart' | 'box' | 'stem'
  tone: string
}

export type Product = {
  id: string
  name: L
  desc: L
  composition: L
  price: number
  oldPrice?: number
  collection: string
  palette: string[]
  image?: string
  badge?: 'new' | 'hit'
  ready?: boolean
  size: string
  popularity: number
  createdAt: number
}

export const collections: Collection[] = [
  { id: 'galaxy', name: { az: 'Qalaktika', ru: 'Галактика', en: 'Galaxy' }, icon: 'galaxy', tone: '#7b5cff' },
  { id: 'zodiac', name: { az: 'Bürclər', ru: 'Знаки зодиака', en: 'Zodiac' }, icon: 'zodiac', tone: '#3fb6ff' },
  { id: 'birthday', name: { az: 'Ad günü', ru: 'День рождения', en: 'Birthday' }, icon: 'cake', tone: '#ff8a5c' },
  { id: 'love', name: { az: 'Sevgi', ru: 'Любовь', en: 'Love' }, icon: 'heart', tone: '#ff5c9a' },
  { id: 'box', name: { az: 'Qutuda', ru: 'В коробке', en: 'In a box' }, icon: 'box', tone: '#c08bff' },
  { id: 'mono', name: { az: 'Mono', ru: 'Моно', en: 'Mono' }, icon: 'stem', tone: '#4fd1a5' },
]

export const priceRanges = [
  { id: 'lt150', min: 0, max: 149 },
  { id: '150-250', min: 150, max: 250 },
  { id: '250-500', min: 251, max: 500 },
  { id: 'gt500', min: 501, max: Infinity },
]

const day = 86_400_000
const base = Date.UTC(2026, 11, 1)

export const seedProducts: Product[] = [
  {
    id: 'andromeda',
    name: { az: 'Andromeda', ru: 'Андромеда', en: 'Andromeda' },
    desc: {
      az: 'Lavanda, bənövşəyi və gümüşü çalarlarda geniş buket. Sanki uzaq qalaktikadan gəlib.',
      ru: 'Пышный букет в лавандовых, фиолетовых и серебристых тонах. Будто прилетел из соседней галактики.',
      en: 'A lush bouquet in lavender, violet and silver tones, as if it drifted in from a neighbouring galaxy.',
    },
    composition: {
      az: 'Bənövşəyi qızılgül, lizianthus, limonium, evkalipt',
      ru: 'Фиолетовая роза, лизиантус, лимониум, эвкалипт',
      en: 'Purple rose, lisianthus, limonium, eucalyptus',
    },
    price: 285,
    collection: 'galaxy',
    palette: ['#8f6bff', '#c9b5ff', '#5b3fd1', '#e9e2ff'],
    badge: 'hit',
    ready: true,
    size: '45 × 35 cm',
    popularity: 98,
    createdAt: base - 40 * day,
  },
  {
    id: 'nebula',
    name: { az: 'Dumanlıq', ru: 'Туманность', en: 'Nebula' },
    desc: {
      az: 'Çəhrayı və mavi pionlar, yumşaq bir duman kimi. Ad günü və ya sadəcə "səni düşünürəm" üçün.',
      ru: 'Розовые и голубые пионовидные цветы, мягкие как облако туманности. Для дня рождения или просто «думаю о тебе».',
      en: 'Pink and blue peony blooms, soft as a nebula cloud. For a birthday or simply "thinking of you".',
    },
    composition: {
      az: 'Pion, hortenziya, sprey qızılgül, delfinium',
      ru: 'Пион, гортензия, кустовая роза, дельфиниум',
      en: 'Peony, hydrangea, spray rose, delphinium',
    },
    price: 340,
    oldPrice: 380,
    collection: 'galaxy',
    palette: ['#ff9ccf', '#9fc8ff', '#ffd1ea', '#6d8bff'],
    badge: 'hit',
    size: '50 × 40 cm',
    popularity: 95,
    createdAt: base - 35 * day,
  },
  {
    id: 'supernova',
    name: { az: 'Supernova', ru: 'Сверхновая', en: 'Supernova' },
    desc: {
      az: 'Parlaq narıncı və qızılı partlayış. Ən cəsur təbriklər üçün.',
      ru: 'Яркая вспышка оранжевого и золотого. Для самых смелых поздравлений.',
      en: 'A bright burst of orange and gold for the boldest celebrations.',
    },
    composition: {
      az: 'Qerbera, narıncı qızılgül, solidaqo, hiperikum',
      ru: 'Гербера, оранжевая роза, солидаго, гиперикум',
      en: 'Gerbera, orange rose, solidago, hypericum',
    },
    price: 210,
    collection: 'birthday',
    palette: ['#ff8a3d', '#ffc94a', '#ff5c5c', '#ffe7a3'],
    badge: 'new',
    ready: true,
    size: '40 × 30 cm',
    popularity: 80,
    createdAt: base - 3 * day,
  },
  {
    id: 'aries',
    name: { az: 'Qoç', ru: 'Овен', en: 'Aries' },
    desc: {
      az: 'Qoç bürcü üçün: qırmızı, enerjili və bir az iddialı.',
      ru: 'Для Овна: красный, энергичный и немного дерзкий.',
      en: 'For Aries: red, energetic and a little daring.',
    },
    composition: {
      az: 'Qırmızı qızılgül, anemon, skimmiya',
      ru: 'Красная роза, анемон, скиммия',
      en: 'Red rose, anemone, skimmia',
    },
    price: 175,
    collection: 'zodiac',
    palette: ['#e8243c', '#ff6b6b', '#2b1a2f', '#ffb3b3'],
    size: '35 × 30 cm',
    popularity: 70,
    createdAt: base - 20 * day,
  },
  {
    id: 'pisces',
    name: { az: 'Balıqlar', ru: 'Рыбы', en: 'Pisces' },
    desc: {
      az: 'Dəniz kimi yumşaq mavi və firuzəyi çalarlar. Xəyalpərəstlər üçün.',
      ru: 'Мягкие голубые и бирюзовые оттенки, как морская гладь. Для мечтателей.',
      en: 'Soft blues and turquoise like a calm sea. For the dreamers.',
    },
    composition: {
      az: 'Mavi hortenziya, delfinium, eustoma, evkalipt',
      ru: 'Голубая гортензия, дельфиниум, эустома, эвкалипт',
      en: 'Blue hydrangea, delphinium, eustoma, eucalyptus',
    },
    price: 230,
    collection: 'zodiac',
    palette: ['#5cc8ff', '#8fe3e0', '#3a7bff', '#e0f7ff'],
    badge: 'new',
    size: '40 × 35 cm',
    popularity: 74,
    createdAt: base - 2 * day,
  },
  {
    id: 'leo',
    name: { az: 'Şir', ru: 'Лев', en: 'Leo' },
    desc: {
      az: 'Günəş kimi qızılı və sarı. Diqqət mərkəzində olmağı sevənlər üçün.',
      ru: 'Золотой и солнечный. Для тех, кто любит быть в центре внимания.',
      en: 'Golden and sunny, for those who love the spotlight.',
    },
    composition: {
      az: 'Günəbaxan, sarı qızılgül, kraspediya',
      ru: 'Подсолнух, жёлтая роза, краспедия',
      en: 'Sunflower, yellow rose, craspedia',
    },
    price: 160,
    collection: 'zodiac',
    palette: ['#ffc531', '#ffdf6e', '#ff9f1c', '#fff2c2'],
    ready: true,
    size: '35 × 30 cm',
    popularity: 66,
    createdAt: base - 25 * day,
  },
  {
    id: 'stardust',
    name: { az: 'Ulduz tozu', ru: 'Звёздная пыль', en: 'Stardust' },
    desc: {
      az: 'Ağ və krem tonlarda incə buket, gipsofila ulduzları ilə.',
      ru: 'Нежный букет в белых и кремовых тонах, усыпанный звёздами гипсофилы.',
      en: 'A delicate white and cream bouquet scattered with gypsophila stars.',
    },
    composition: {
      az: 'Ağ qızılgül, gipsofila, matthiola, ozotamnus',
      ru: 'Белая роза, гипсофила, маттиола, озотамнус',
      en: 'White rose, gypsophila, matthiola, ozothamnus',
    },
    price: 195,
    collection: 'love',
    palette: ['#fff8ef', '#f4e4cf', '#ffffff', '#e6dccf'],
    ready: true,
    size: '40 × 30 cm',
    popularity: 88,
    createdAt: base - 15 * day,
  },
  {
    id: 'red-giant',
    name: { az: 'Qırmızı nəhəng', ru: 'Красный гигант', en: 'Red Giant' },
    desc: {
      az: '51 qırmızı qızılgül. Böyük hisslər üçün böyük cavab.',
      ru: '51 красная роза. Большой ответ на большие чувства.',
      en: '51 red roses. A big answer to big feelings.',
    },
    composition: {
      az: '51 qırmızı qızılgül (Ekvador)',
      ru: '51 красная роза (Эквадор)',
      en: '51 red roses (Ecuador)',
    },
    price: 520,
    collection: 'love',
    palette: ['#d0102c', '#a30d24', '#ff3b55', '#7a0a1c'],
    badge: 'hit',
    size: '60 × 50 cm',
    popularity: 99,
    createdAt: base - 50 * day,
  },
  {
    id: 'orbit',
    name: { az: 'Orbit', ru: 'Орбита', en: 'Orbit' },
    desc: {
      az: 'Dairəvi qutuda çəhrayı qızılgüllər. Vazaya ehtiyac yoxdur.',
      ru: 'Розовые розы в круглой шляпной коробке. Вазу искать не придётся.',
      en: 'Pink roses in a round hat box. No vase required.',
    },
    composition: {
      az: 'Çəhrayı qızılgül, sprey qızılgül, evkalipt',
      ru: 'Розовая роза, кустовая роза, эвкалипт',
      en: 'Pink rose, spray rose, eucalyptus',
    },
    price: 245,
    collection: 'box',
    palette: ['#ff7eb6', '#ffc2dc', '#ff4f9a', '#ffe3ef'],
    ready: true,
    size: 'Ø 25 cm',
    popularity: 90,
    createdAt: base - 10 * day,
  },
  {
    id: 'saturn-box',
    name: { az: 'Saturn qutusu', ru: 'Коробка «Сатурн»', en: 'Saturn Box' },
    desc: {
      az: 'Qum və şaftalı çalarları, makaronlarla birlikdə qutuda.',
      ru: 'Песочные и персиковые оттенки в коробке вместе с макаронс.',
      en: 'Sand and peach shades in a box, paired with macarons.',
    },
    composition: {
      az: 'Şaftalı qızılgül, pion qızılgül, makaron (6 əd.)',
      ru: 'Персиковая роза, пионовидная роза, макаронс (6 шт.)',
      en: 'Peach rose, garden rose, macarons (6 pcs)',
    },
    price: 310,
    collection: 'box',
    palette: ['#ffb38a', '#ffd9c2', '#f08c6a', '#fff0e6'],
    badge: 'new',
    size: '30 × 30 cm',
    popularity: 72,
    createdAt: base - 1 * day,
  },
  {
    id: 'mono-tulip',
    name: { az: 'Mono: lalələr', ru: 'Моно: тюльпаны', en: 'Mono: tulips' },
    desc: {
      az: '25 lalə, bir rəngdə. Sadə, təmiz və həmişə yerində.',
      ru: '25 тюльпанов одного цвета. Просто, чисто и всегда к месту.',
      en: '25 tulips in one colour. Simple, clean and always right.',
    },
    composition: {
      az: '25 lalə (rəngi seçə bilərsiniz)',
      ru: '25 тюльпанов (цвет на выбор)',
      en: '25 tulips (colour of your choice)',
    },
    price: 120,
    collection: 'mono',
    palette: ['#ff6fa8', '#ff9cc5', '#ff4f8f', '#ffd6e6'],
    ready: true,
    size: '40 × 25 cm',
    popularity: 84,
    createdAt: base - 12 * day,
  },
  {
    id: 'mono-chrysanthemum',
    name: { az: 'Mono: xrizantema', ru: 'Моно: хризантемы', en: 'Mono: chrysanthemums' },
    desc: {
      az: 'Yaşıl-ağ sprey xrizantemalar. Uzun müddət təzə qalır.',
      ru: 'Бело-зелёные кустовые хризантемы. Долго стоят и радуют.',
      en: 'White-green spray chrysanthemums that stay fresh for a long time.',
    },
    composition: {
      az: 'Sprey xrizantema "Santini", yaşıllıq',
      ru: 'Кустовая хризантема «Сантини», зелень',
      en: '"Santini" spray chrysanthemum, greenery',
    },
    price: 95,
    collection: 'mono',
    palette: ['#c9f27a', '#ffffff', '#9bd65a', '#eefbd5'],
    size: '35 × 25 cm',
    popularity: 60,
    createdAt: base - 30 * day,
  },
  {
    id: 'milky-way',
    name: { az: 'Süd yolu', ru: 'Млечный путь', en: 'Milky Way' },
    desc: {
      az: 'Ağ və bənövşəyi qarışıq, gümüşü yarpaqlarla. Toy və nişan üçün ideal.',
      ru: 'Белый и сиреневый микс с серебристой листвой. Идеален для свадьбы и помолвки.',
      en: 'A white and lilac mix with silvery leaves. Perfect for weddings and engagements.',
    },
    composition: {
      az: 'Ağ pion, lilak lizianthus, seneçio, evkalipt',
      ru: 'Белый пион, сиреневый лизиантус, сенецио, эвкалипт',
      en: 'White peony, lilac lisianthus, senecio, eucalyptus',
    },
    price: 420,
    collection: 'galaxy',
    palette: ['#f3eeff', '#c7b3ff', '#ffffff', '#a58cff'],
    size: '50 × 40 cm',
    popularity: 77,
    createdAt: base - 7 * day,
  },
  {
    id: 'birthday-comet',
    name: { az: 'Kometa', ru: 'Комета', en: 'Comet' },
    desc: {
      az: 'Şən və rəngarəng, şar kimi parlaq. Uşaqlar da, böyüklər də sevir.',
      ru: 'Весёлый и разноцветный, яркий как воздушный шар. Нравится и детям, и взрослым.',
      en: 'Cheerful and colourful, bright as a balloon. Loved by kids and grown-ups alike.',
    },
    composition: {
      az: 'Qerbera, sprey qızılgül, alstromeriya, xrizantema',
      ru: 'Гербера, кустовая роза, альстромерия, хризантема',
      en: 'Gerbera, spray rose, alstroemeria, chrysanthemum',
    },
    price: 145,
    collection: 'birthday',
    palette: ['#ff6fa8', '#ffc531', '#5cc8ff', '#8f6bff'],
    ready: true,
    size: '40 × 30 cm',
    popularity: 82,
    createdAt: base - 18 * day,
  },
  {
    id: 'eclipse',
    name: { az: 'Tutulma', ru: 'Затмение', en: 'Eclipse' },
    desc: {
      az: 'Tünd bordo və qara-bənövşəyi. Dramatik, zərif və yaddaqalan.',
      ru: 'Тёмный бордо и чёрно-фиолетовый. Драматично, изысканно и запоминается.',
      en: 'Deep burgundy and black-violet. Dramatic, refined and unforgettable.',
    },
    composition: {
      az: 'Kala, bordo qızılgül, skabioza, amarant',
      ru: 'Калла, бордовая роза, скабиоза, амарант',
      en: 'Calla, burgundy rose, scabiosa, amaranth',
    },
    price: 360,
    collection: 'love',
    palette: ['#6b0f2a', '#3b0d3f', '#a01848', '#d46a8c'],
    badge: 'new',
    size: '45 × 35 cm',
    popularity: 69,
    createdAt: base - 4 * day,
  },
  {
    id: 'moon-box',
    name: { az: 'Ay qutusu', ru: 'Лунная коробка', en: 'Moon Box' },
    desc: {
      az: 'Ağ qızılgüllər və gümüşü dekor ilə ay kimi dairəvi qutu.',
      ru: 'Круглая коробка как полная луна: белые розы и серебристый декор.',
      en: 'A round box like a full moon: white roses with silver accents.',
    },
    composition: {
      az: '35 ağ qızılgül, gümüşü dekor',
      ru: '35 белых роз, серебристый декор',
      en: '35 white roses, silver décor',
    },
    price: 560,
    collection: 'box',
    palette: ['#ffffff', '#e8e8f5', '#cfd3ff', '#f7f7ff'],
    size: 'Ø 35 cm',
    popularity: 65,
    createdAt: base - 22 * day,
  },
]
