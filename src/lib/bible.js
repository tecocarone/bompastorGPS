// Serviço de Bíblia — busca versículos por REFERÊNCIA na tradução oficial
// de cada idioma (não tradução de máquina). Fonte: wldeh/bible-api via CDN jsDelivr.
//
// A grande sacada: o admin digita apenas "Provérbios 4:23" e cada participante
// vê o versículo já na versão oficial do seu idioma.

const CDN = 'https://cdn.jsdelivr.net/gh/wldeh/bible-api/bibles'

// Versões por idioma, em ordem de preferência (com fallback).
const VERSIONS = {
  pt: ['pt-nvi', 'pt-aa'],        // NVI (preferida) -> Almeida Atualizada
  en: ['en-niv', 'en-bsb', 'en-kjv'],
  es: ['es-rvr1960', 'es-nvi', 'es-rvr1909'],
}

// Mapa de nomes de livros (PT digitado pelo admin) -> slug em inglês usado na API.
// Cobre os 66 livros. O admin pode digitar em PT, EN ou ES — normalizamos.
const BOOK_MAP = {
  // Pentateuco
  'genesis': 'genesis', 'génesis': 'genesis', 'gênesis': 'genesis', 'gn': 'genesis',
  'exodo': 'exodus', 'êxodo': 'exodus', 'exodus': 'exodus', 'ex': 'exodus', 'éxodo': 'exodus',
  'levitico': 'leviticus', 'levítico': 'leviticus', 'leviticus': 'leviticus', 'lv': 'leviticus',
  'numeros': 'numbers', 'números': 'numbers', 'numbers': 'numbers', 'nm': 'numbers',
  'deuteronomio': 'deuteronomy', 'deuteronômio': 'deuteronomy', 'deuteronomy': 'deuteronomy', 'dt': 'deuteronomy',
  // Históricos
  'josue': 'joshua', 'josué': 'joshua', 'joshua': 'joshua', 'js': 'joshua',
  'juizes': 'judges', 'juízes': 'judges', 'judges': 'judges', 'jueces': 'judges', 'jz': 'judges',
  'rute': 'ruth', 'ruth': 'ruth', 'rut': 'ruth', 'rt': 'ruth',
  '1 samuel': '1-samuel', '1samuel': '1-samuel', '1 sm': '1-samuel', '1sm': '1-samuel',
  '2 samuel': '2-samuel', '2samuel': '2-samuel', '2 sm': '2-samuel', '2sm': '2-samuel',
  '1 reis': '1-kings', '1reis': '1-kings', '1 kings': '1-kings', '1 reyes': '1-kings', '1rs': '1-kings',
  '2 reis': '2-kings', '2reis': '2-kings', '2 kings': '2-kings', '2 reyes': '2-kings', '2rs': '2-kings',
  '1 cronicas': '1-chronicles', '1 crônicas': '1-chronicles', '1 chronicles': '1-chronicles', '1cr': '1-chronicles',
  '2 cronicas': '2-chronicles', '2 crônicas': '2-chronicles', '2 chronicles': '2-chronicles', '2cr': '2-chronicles',
  'esdras': 'ezra', 'ezra': 'ezra', 'ed': 'ezra',
  'neemias': 'nehemiah', 'nehemiah': 'nehemiah', 'nehemías': 'nehemiah', 'ne': 'nehemiah',
  'ester': 'esther', 'esther': 'esther', 'et': 'esther',
  // Poéticos
  'jo': 'job', 'job': 'job', 'jó': 'job',
  'salmos': 'psalms', 'salmo': 'psalms', 'psalms': 'psalms', 'psalm': 'psalms', 'sl': 'psalms',
  'proverbios': 'proverbs', 'provérbios': 'proverbs', 'proverbs': 'proverbs', 'proverbios ': 'proverbs', 'pv': 'proverbs', 'pr': 'proverbs',
  'eclesiastes': 'ecclesiastes', 'ecclesiastes': 'ecclesiastes', 'eclesiastés': 'ecclesiastes', 'ec': 'ecclesiastes',
  'canticos': 'song-of-solomon', 'cânticos': 'song-of-solomon', 'cantares': 'song-of-solomon', 'song of solomon': 'song-of-solomon', 'ct': 'song-of-solomon',
  // Profetas maiores
  'isaias': 'isaiah', 'isaías': 'isaiah', 'isaiah': 'isaiah', 'is': 'isaiah',
  'jeremias': 'jeremiah', 'jeremiah': 'jeremiah', 'jeremías': 'jeremiah', 'jr': 'jeremiah',
  'lamentacoes': 'lamentations', 'lamentações': 'lamentations', 'lamentations': 'lamentations', 'lm': 'lamentations',
  'ezequiel': 'ezekiel', 'ezekiel': 'ezekiel', 'ez': 'ezekiel',
  'daniel': 'daniel', 'dn': 'daniel',
  // Profetas menores
  'oseias': 'hosea', 'oséias': 'hosea', 'hosea': 'hosea', 'oseas': 'hosea', 'os': 'hosea',
  'joel': 'joel', 'jl': 'joel',
  'amos': 'amos', 'amós': 'amos', 'am': 'amos',
  'obadias': 'obadiah', 'obadiah': 'obadiah', 'abdías': 'obadiah', 'ob': 'obadiah',
  'jonas': 'jonah', 'jonah': 'jonah', 'jonás': 'jonah', 'jn': 'jonah',
  'miqueias': 'micah', 'miquéias': 'micah', 'micah': 'micah', 'miqueas': 'micah', 'mq': 'micah',
  'naum': 'nahum', 'nahum': 'nahum', 'nahúm': 'nahum', 'na': 'nahum',
  'habacuque': 'habakkuk', 'habakkuk': 'habakkuk', 'habacuc': 'habakkuk', 'hc': 'habakkuk',
  'sofonias': 'zephaniah', 'sofonías': 'zephaniah', 'zephaniah': 'zephaniah', 'sf': 'zephaniah',
  'ageu': 'haggai', 'haggai': 'haggai', 'hageo': 'haggai', 'ag': 'haggai',
  'zacarias': 'zechariah', 'zacarías': 'zechariah', 'zechariah': 'zechariah', 'zc': 'zechariah',
  'malaquias': 'malachi', 'malaquías': 'malachi', 'malachi': 'malachi', 'ml': 'malachi',
  // Evangelhos + Atos
  'mateus': 'matthew', 'matthew': 'matthew', 'mateo': 'matthew', 'mt': 'matthew',
  'marcos': 'mark', 'mark': 'mark', 'mc': 'mark',
  'lucas': 'luke', 'luke': 'luke', 'lc': 'luke',
  'joao': 'john', 'joão': 'john', 'john': 'john', 'juan': 'john', 'jo ': 'john',
  'atos': 'acts', 'acts': 'acts', 'hechos': 'acts', 'at': 'acts',
  // Cartas paulinas
  'romanos': 'romans', 'romans': 'romans', 'rm': 'romans',
  '1 corintios': '1-corinthians', '1 coríntios': '1-corinthians', '1 corinthians': '1-corinthians', '1co': '1-corinthians',
  '2 corintios': '2-corinthians', '2 coríntios': '2-corinthians', '2 corinthians': '2-corinthians', '2co': '2-corinthians',
  'galatas': 'galatians', 'gálatas': 'galatians', 'galatians': 'galatians', 'gl': 'galatians',
  'efesios': 'ephesians', 'efésios': 'ephesians', 'ephesians': 'ephesians', 'ef': 'ephesians',
  'filipenses': 'philippians', 'philippians': 'philippians', 'fp': 'philippians',
  'colossenses': 'colossians', 'colossians': 'colossians', 'colosenses': 'colossians', 'cl': 'colossians',
  '1 tessalonicenses': '1-thessalonians', '1 thessalonians': '1-thessalonians', '1ts': '1-thessalonians',
  '2 tessalonicenses': '2-thessalonians', '2 thessalonians': '2-thessalonians', '2ts': '2-thessalonians',
  '1 timoteo': '1-timothy', '1 timóteo': '1-timothy', '1 timothy': '1-timothy', '1tm': '1-timothy',
  '2 timoteo': '2-timothy', '2 timóteo': '2-timothy', '2 timothy': '2-timothy', '2tm': '2-timothy',
  'tito': 'titus', 'titus': 'titus', 'tt': 'titus',
  'filemom': 'philemon', 'philemon': 'philemon', 'filemón': 'philemon', 'fm': 'philemon',
  'hebreus': 'hebrews', 'hebrews': 'hebrews', 'hebreos': 'hebrews', 'hb': 'hebrews',
  // Cartas gerais + Apocalipse
  'tiago': 'james', 'james': 'james', 'santiago': 'james', 'tg': 'james',
  '1 pedro': '1-peter', '1 peter': '1-peter', '1pe': '1-peter',
  '2 pedro': '2-peter', '2 peter': '2-peter', '2pe': '2-peter',
  '1 joao': '1-john', '1 joão': '1-john', '1 john': '1-john', '1 juan': '1-john', '1jo': '1-john',
  '2 joao': '2-john', '2 joão': '2-john', '2 john': '2-john', '2 juan': '2-john', '2jo': '2-john',
  '3 joao': '3-john', '3 joão': '3-john', '3 john': '3-john', '3 juan': '3-john', '3jo': '3-john',
  'judas': 'jude', 'jude': 'jude', 'jd': 'jude',
  'apocalipse': 'revelation', 'revelation': 'revelation', 'apocalipsis': 'revelation', 'ap': 'revelation',
}

// Normaliza string: minúscula, sem acento duplicado de espaço
function normalize(str) {
  return str.trim().toLowerCase().replace(/\s+/g, ' ')
}

// Faz parse de uma referência tipo "Provérbios 4:23" ou "João 3:16-17"
// Retorna { bookSlug, chapter, verseStart, verseEnd } ou null.
export function parseReference(ref) {
  if (!ref) return null
  const cleaned = normalize(ref)
  // separa o "livro" (pode ter número na frente: "1 João") do "capítulo:versículo"
  const match = cleaned.match(/^(.*?)\s+(\d+):(\d+)(?:-(\d+))?$/)
  if (!match) return null
  const [, bookRaw, chapter, vStart, vEnd] = match
  const bookSlug = BOOK_MAP[normalize(bookRaw)]
  if (!bookSlug) return null
  return {
    bookSlug,
    chapter: parseInt(chapter, 10),
    verseStart: parseInt(vStart, 10),
    verseEnd: vEnd ? parseInt(vEnd, 10) : parseInt(vStart, 10),
  }
}

// Cache em memória pra não repetir requests durante a mesma sessão.
const cache = new Map()

async function fetchVerse(version, bookSlug, chapter, verse) {
  const url = `${CDN}/${version}/books/${bookSlug}/chapters/${chapter}/verses/${verse}.json`
  const key = url
  if (cache.has(key)) return cache.get(key)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`verse not found: ${url}`)
  const data = await res.json()
  cache.set(key, data)
  return data
}

// Busca o texto do versículo (ou intervalo) num idioma, tentando os fallbacks.
// Retorna { text, version } ou lança erro se nenhuma versão funcionar.
export async function getVerseText(ref, lang) {
  const parsed = parseReference(ref)
  if (!parsed) return null
  const versions = VERSIONS[lang] || VERSIONS.pt

  for (const version of versions) {
    try {
      const parts = []
      for (let v = parsed.verseStart; v <= parsed.verseEnd; v++) {
        const data = await fetchVerse(version, parsed.bookSlug, parsed.chapter, v)
        if (data && data.text) parts.push(data.text.trim())
      }
      if (parts.length) {
        return { text: parts.join(' '), version: version.toUpperCase().replace('-', ' ') }
      }
    } catch {
      // tenta a próxima versão
      continue
    }
  }
  return null
}

// Valida se uma referência é reconhecível (usado no painel admin)
export function isValidReference(ref) {
  return parseReference(ref) !== null
}
