// Tradução automática gratuita via endpoint público do Google Translate.
// Sem chave de API. Usado no painel Admin para sugerir traduções PT->EN/ES
// que o pastor pode revisar antes de publicar.

const ENDPOINT = 'https://translate.googleapis.com/translate_a/single'

// Traduz um texto de um idioma para outro.
// from/to usam códigos ISO: 'pt', 'en', 'es'
export async function translateText(text, from, to) {
  if (!text || !text.trim()) return ''
  if (from === to) return text

  const url =
    `${ENDPOINT}?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`

  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error('translate failed')
    const data = await res.json()
    // A resposta é um array aninhado; o texto traduzido fica em data[0][n][0]
    const translated = (data[0] || [])
      .map((chunk) => (chunk && chunk[0] ? chunk[0] : ''))
      .join('')
    return translated || text
  } catch (err) {
    console.warn('Tradução automática falhou, retornando texto original:', err)
    return text
  }
}

// Traduz um objeto { pt: "..." } gerando { pt, en, es }
export async function translateToAll(ptText) {
  if (!ptText || !ptText.trim()) return { pt: '', en: '', es: '' }
  const [en, es] = await Promise.all([
    translateText(ptText, 'pt', 'en'),
    translateText(ptText, 'pt', 'es'),
  ])
  return { pt: ptText, en, es }
}
