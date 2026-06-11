import { supabase, isSupabaseConfigured } from './supabase'

// ============================================================
// Camada de dados. Se o Supabase estiver configurado, usa o banco real.
// Caso contrário, usa um mock em memória pra você poder navegar o app
// (modo preview) antes de plugar suas credenciais.
// ============================================================

// ---------- MOCK (modo preview) ----------
const mockGroups = [
  { id: 'g1', name: 'Louver Jovens', password: '1234', created_at: new Date().toISOString() },
  { id: 'g2', name: 'Dare Família', password: '1234', created_at: new Date().toISOString() },
  { id: 'g3', name: 'Marrieny Família', password: '1234', created_at: new Date().toISOString() },
  { id: 'g4', name: 'GPS Online', password: '1234', created_at: new Date().toISOString() },
]

const mockDiscussion = {
  id: 'd1',
  status: 'published',
  week_of: new Date().toISOString().slice(0, 10),
  title: { pt: 'Não Siga o Seu Coração', en: 'Don\u2019t Follow Your Heart', es: 'No Sigas Tu Corazón' },
  base_reference: 'Provérbios 4:23',
  sections: [
    {
      id: 's0', type: 'cover', order: 0,
      title: { pt: 'Não Siga o Seu Coração', en: 'Don\u2019t Follow Your Heart', es: 'No Sigas Tu Corazón' },
      body: { pt: '', en: '', es: '' },
      reference: 'Provérbios 4:23',
    },
    {
      id: 's1', type: 'poll', order: 1,
      title: { pt: 'Quebra-gelo', en: 'Ice-breaker', es: 'Rompehielos' },
      prompt: { pt: 'Qual é a série do mês?', en: 'What\u2019s the series of the month?', es: '¿Cuál es la serie del mes?' },
      body: { pt: '', en: '', es: '' },
    },
    {
      id: 's2', type: 'poll', order: 2,
      title: { pt: 'Relembrando', en: 'Recalling', es: 'Recordando' },
      prompt: { pt: 'Qual foi o tema do último culto?', en: 'What was the theme of the last service?', es: '¿Cuál fue el tema del último culto?' },
      body: { pt: '', en: '', es: '' },
    },
    {
      id: 's3', type: 'text', order: 3,
      title: { pt: 'Introdução', en: 'Introduction', es: 'Introducción' },
      body: {
        pt: 'Vivemos em uma cultura que constantemente nos incentiva a "seguir o coração". Porém, a Bíblia nos ensina algo diferente: Deus não nos manda seguir o coração, mas guardá-lo.',
        en: 'We live in a culture that constantly encourages us to "follow our heart." But the Bible teaches us something different: God does not tell us to follow our heart, but to guard it.',
        es: 'Vivimos en una cultura que constantemente nos anima a "seguir el corazón". Pero la Biblia nos enseña algo diferente: Dios no nos manda seguir el corazón, sino guardarlo.',
      },
    },
    {
      id: 's4', type: 'verse', order: 4,
      title: { pt: 'Texto Base', en: 'Base Text', es: 'Texto Base' },
      reference: 'Provérbios 4:23',
      body: { pt: '', en: '', es: '' },
    },
    {
      id: 's5', type: 'question', order: 5,
      title: { pt: 'Perguntas para Compartilhar', en: 'Questions to Share', es: 'Preguntas para Compartir' },
      body: {
        pt: 'O que mais chamou sua atenção na mensagem?',
        en: 'What stood out to you most in the message?',
        es: '¿Qué fue lo que más te llamó la atención del mensaje?',
      },
    },
    {
      id: 's6', type: 'question', order: 6,
      title: { pt: '', en: '', es: '' },
      body: {
        pt: 'Quais são algumas coisas que podem contaminar o coração de uma pessoa atualmente?',
        en: 'What are some things that can contaminate a person\u2019s heart today?',
        es: '¿Cuáles son algunas cosas que pueden contaminar el corazón de una persona hoy?',
      },
    },
    {
      id: 's7', type: 'challenge', order: 7,
      title: { pt: 'Desafio da Semana', en: 'Weekly Challenge', es: 'Desafío de la Semana' },
      body: {
        pt: 'Todos os dias, antes de tomar uma decisão importante, ore: "Senhor, ajuda-me a não seguir apenas o que sinto, mas a obedecer àquilo que o Senhor me ensina."',
        en: 'Every day, before making an important decision, pray: "Lord, help me not to follow only what I feel, but to obey what You teach me."',
        es: 'Cada día, antes de tomar una decisión importante, ora: "Señor, ayúdame a no seguir solo lo que siento, sino a obedecer lo que Tú me enseñas."',
      },
    },
  ],
}

let mockState = {
  groups: [...mockGroups],
  discussion: JSON.parse(JSON.stringify(mockDiscussion)),
}

// ---------- API pública ----------

export async function fetchGroups() {
  if (!isSupabaseConfigured) return mockState.groups
  const { data, error } = await supabase
    .from('groups')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function createGroup(name, password) {
  if (!isSupabaseConfigured) {
    const g = { id: 'g' + Date.now(), name, password, created_at: new Date().toISOString() }
    mockState.groups.push(g)
    return g
  }
  const { data, error } = await supabase
    .from('groups')
    .insert({ name, password })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateGroup(id, fields) {
  if (!isSupabaseConfigured) {
    mockState.groups = mockState.groups.map((g) => (g.id === id ? { ...g, ...fields } : g))
    return
  }
  const { error } = await supabase.from('groups').update(fields).eq('id', id)
  if (error) throw error
}

export async function deleteGroup(id) {
  if (!isSupabaseConfigured) {
    mockState.groups = mockState.groups.filter((g) => g.id !== id)
    return
  }
  const { error } = await supabase.from('groups').delete().eq('id', id)
  if (error) throw error
}

// Verifica a senha de um grupo (ou do admin). Retorna boolean.
export async function checkGroupPassword(groupId, password) {
  const groups = await fetchGroups()
  const g = groups.find((x) => x.id === groupId)
  return g && g.password === password
}

// A discussão publicada da semana atual (a única visível para os líderes)
export async function fetchActiveDiscussion() {
  if (!isSupabaseConfigured) {
    return mockState.discussion.status === 'published' ? mockState.discussion : null
  }
  const { data, error } = await supabase
    .from('discussions')
    .select('*')
    .eq('status', 'published')
    .order('week_of', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

// Para o admin: a discussão em edição (published ou draft mais recente)
export async function fetchEditableDiscussion() {
  if (!isSupabaseConfigured) return mockState.discussion
  const { data, error } = await supabase
    .from('discussions')
    .select('*')
    .order('week_of', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveDiscussion(discussion) {
  if (!isSupabaseConfigured) {
    mockState.discussion = JSON.parse(JSON.stringify(discussion))
    return mockState.discussion
  }
  const payload = {
    title: discussion.title,
    base_reference: discussion.base_reference,
    sections: discussion.sections,
    status: discussion.status,
    week_of: discussion.week_of || new Date().toISOString().slice(0, 10),
  }
  if (discussion.id) {
    const { data, error } = await supabase
      .from('discussions')
      .update(payload)
      .eq('id', discussion.id)
      .select()
      .single()
    if (error) throw error
    return data
  } else {
    const { data, error } = await supabase
      .from('discussions')
      .insert(payload)
      .select()
      .single()
    if (error) throw error
    return data
  }
}

export async function fetchDiscussionHistory() {
  if (!isSupabaseConfigured) return [mockState.discussion]
  const { data, error } = await supabase
    .from('discussions')
    .select('id, title, week_of, status')
    .order('week_of', { ascending: false })
  if (error) throw error
  return data
}
