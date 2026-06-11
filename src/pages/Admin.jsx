import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '../i18n'
import { Brand, WavesBackground, LanguageSelect, Spinner, Toast } from '../components/Brand'
import {
  fetchEditableDiscussion, saveDiscussion,
  fetchGroups, createGroup, updateGroup, deleteGroup,
} from '../lib/data'
import { translateToAll } from '../lib/translate'
import { isValidReference } from '../lib/bible'

const SECTION_TYPES = ['cover', 'poll', 'text', 'question', 'challenge', 'verse']
const TYPE_LABEL_KEY = {
  cover: 'typeCover', poll: 'typePoll', text: 'typeText',
  question: 'typeQuestion', challenge: 'typeChallenge', verse: 'typeVerse',
}

function emptyML() { return { pt: '', en: '', es: '' } }
function newSection(type) {
  const base = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 5), type, title: emptyML(), body: emptyML() }
  if (type === 'poll') base.prompt = emptyML()
  if (type === 'verse' || type === 'cover') base.reference = ''
  return base
}

export default function Admin() {
  const { t } = useT()
  const navigate = useNavigate()
  const [tab, setTab] = useState('discussions')
  const [toast, setToast] = useState('')

  function flash(msg) { setToast(msg); setTimeout(() => setToast(''), 2200) }

  return (
    <div className="page">
      <WavesBackground />
      <div className="topbar">
        <Brand size={36} />
        <div className="row gap-8">
          <LanguageSelect compact />
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>{t('back')}</button>
        </div>
      </div>

      <div className="container container-wide">
        <div className="slide-up" style={{ marginBottom: 22 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>{t('appSubtitle')}</div>
          <h1 className="display">{t('adminPanel')}</h1>
        </div>

        <div className="tabs">
          <button className={`tab ${tab === 'discussions' ? 'active' : ''}`} onClick={() => setTab('discussions')}>
            {t('tabDiscussions')}
          </button>
          <button className={`tab ${tab === 'groups' ? 'active' : ''}`} onClick={() => setTab('groups')}>
            {t('tabGroups')}
          </button>
        </div>

        {tab === 'discussions' ? <DiscussionsTab flash={flash} /> : <GroupsTab flash={flash} />}
      </div>
      <Toast message={toast} />
    </div>
  )
}

// ============================================================
// ABA 1 — DISCUSSÕES
// ============================================================
function DiscussionsTab({ flash }) {
  const { t } = useT()
  const [disc, setDisc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(null) // seção em edição
  const [addOpen, setAddOpen] = useState(false)

  useEffect(() => {
    fetchEditableDiscussion()
      .then((d) => setDisc(d || {
        title: emptyML(), base_reference: '', sections: [], status: 'draft',
        week_of: new Date().toISOString().slice(0, 10),
      }))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function persist(next, msg) {
    setDisc(next)
    setSaving(true)
    try {
      const saved = await saveDiscussion(next)
      setDisc((cur) => ({ ...cur, id: saved.id }))
      if (msg) flash(msg)
    } catch (e) {
      flash('Erro ao salvar')
    } finally {
      setSaving(false)
    }
  }

  function addSection(type) {
    const sec = newSection(type)
    setAddOpen(false)
    setEditing(sec) // abre editor já com a nova seção
  }

  function saveSection(sec) {
    const sections = [...(disc.sections || [])]
    const idx = sections.findIndex((s) => s.id === sec.id)
    if (idx >= 0) sections[idx] = sec
    else sections.push(sec)
    persist({ ...disc, sections }, t('save'))
    setEditing(null)
  }

  function removeSection(id) {
    persist({ ...disc, sections: disc.sections.filter((s) => s.id !== id) })
  }

  function moveSection(id, dir) {
    const sections = [...disc.sections]
    const i = sections.findIndex((s) => s.id === id)
    const j = i + dir
    if (j < 0 || j >= sections.length) return
    ;[sections[i], sections[j]] = [sections[j], sections[i]]
    persist({ ...disc, sections })
  }

  function togglePublish() {
    const status = disc.status === 'published' ? 'draft' : 'published'
    persist({ ...disc, status }, status === 'published' ? t('published') : t('draft'))
  }

  if (loading) return <div className="center" style={{ padding: 60 }}><Spinner /></div>

  return (
    <div className="slide-up">
      {/* Status + publicar */}
      <div className="card row between" style={{ marginBottom: 16 }}>
        <div className="row gap-12">
          <span className={`pill ${disc.status === 'published' ? 'pill-live' : 'pill-blue'}`}>
            {disc.status === 'published' && <span className="dot" />}
            {disc.status === 'published' ? t('published') : t('draft')}
          </span>
          {saving && <span className="text-faint" style={{ fontSize: 13 }}>{t('saving')}</span>}
        </div>
        <button
          className={`btn btn-sm ${disc.status === 'published' ? 'btn-ghost' : 'btn-primary'}`}
          style={{ width: 'auto' }}
          onClick={togglePublish}
        >
          {disc.status === 'published' ? t('draft') : t('publishDiscussion')}
        </button>
      </div>

      {/* Seções */}
      <div className="stack gap-8" style={{ marginBottom: 16 }}>
        {(disc.sections || []).map((s, i) => (
          <div className="section-item" key={s.id}>
            <div className="section-num">{i + 1}</div>
            <div className="grow" style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>
                {t(TYPE_LABEL_KEY[s.type])}
              </div>
              <div className="text-faint" style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {s.reference || (s.prompt?.pt) || (s.title?.pt) || (s.body?.pt) || '—'}
              </div>
            </div>
            <div className="row gap-8">
              <button className="btn btn-ghost btn-sm" style={{ padding: '6px 9px' }} onClick={() => moveSection(s.id, -1)} disabled={i === 0}>↑</button>
              <button className="btn btn-ghost btn-sm" style={{ padding: '6px 9px' }} onClick={() => moveSection(s.id, 1)} disabled={i === disc.sections.length - 1}>↓</button>
              <button className="btn btn-ghost btn-sm" style={{ padding: '6px 10px' }} onClick={() => setEditing(s)}>{t('edit')}</button>
            </div>
          </div>
        ))}
      </div>

      <button className="btn btn-ghost" onClick={() => setAddOpen(true)}>+ {t('addSection')}</button>

      {/* Modal: escolher tipo de seção */}
      {addOpen && (
        <div className="modal-overlay" onClick={() => setAddOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <h3 style={{ marginBottom: 16, fontSize: 20 }}>{t('sectionType')}</h3>
            <div className="stack gap-8">
              {SECTION_TYPES.map((type) => (
                <button key={type} className="card card-tap row between" style={{ textAlign: 'left' }}
                  onClick={() => addSection(type)}>
                  <span style={{ fontWeight: 600 }}>{t(TYPE_LABEL_KEY[type])}</span>
                  <span className="text-faint">→</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: editor de seção */}
      {editing && (
        <SectionEditor
          section={editing}
          onClose={() => setEditing(null)}
          onSave={saveSection}
          onDelete={() => { removeSection(editing.id); setEditing(null) }}
        />
      )}
    </div>
  )
}

// Editor de uma seção, com tradução automática
function SectionEditor({ section, onClose, onSave, onDelete }) {
  const { t } = useT()
  const [draft, setDraft] = useState(JSON.parse(JSON.stringify(section)))
  const [translating, setTranslating] = useState(false)

  const hasText = draft.type !== 'verse'
  const hasBody = ['text', 'question', 'challenge'].includes(draft.type)
  const hasTitle = draft.type !== 'cover' // capa usa o título da discussão
  const hasPrompt = draft.type === 'poll'
  const hasRef = draft.type === 'verse' || draft.type === 'cover'

  function setML(field, lang, value) {
    setDraft((d) => ({ ...d, [field]: { ...d[field], [lang]: value } }))
  }

  // Traduz PT -> EN/ES de todos os campos multilíngues
  async function autoTranslate() {
    setTranslating(true)
    try {
      const fields = ['title', 'body', 'prompt'].filter((f) => draft[f])
      const updates = {}
      for (const f of fields) {
        if (draft[f].pt && draft[f].pt.trim()) {
          updates[f] = await translateToAll(draft[f].pt)
        }
      }
      setDraft((d) => ({ ...d, ...updates }))
    } finally {
      setTranslating(false)
    }
  }

  const refValid = !hasRef || !draft.reference || isValidReference(draft.reference)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="row between" style={{ marginBottom: 18 }}>
          <h3 style={{ fontSize: 20 }}>{t(TYPE_LABEL_KEY[draft.type])}</h3>
          <button className="btn btn-ghost btn-sm" style={{ width: 'auto' }} onClick={onClose}>✕</button>
        </div>

        {/* Referência (verse/cover) */}
        {hasRef && (
          <div className="field">
            <label>{t('verseReference')}</label>
            <input className="input" value={draft.reference || ''}
              onChange={(e) => setDraft((d) => ({ ...d, reference: e.target.value }))}
              placeholder="João 3:16" />
            {draft.reference && (
              <div style={{ fontSize: 13, marginTop: 6, color: refValid ? 'var(--blue-soft)' : '#ff6b6b' }}>
                {refValid ? `✓ ${t('validReference')}` : t('invalidReference')}
              </div>
            )}
          </div>
        )}

        {/* Campos multilíngues: PT é digitado, EN/ES traduzidos/revisados */}
        {hasTitle && <MLField label={t('sectionTitle')} field="title" draft={draft} setML={setML} />}
        {hasPrompt && <MLField label={t('pollPrompt')} field="prompt" draft={draft} setML={setML} />}
        {hasBody && <MLField label={t('sectionBody')} field="body" draft={draft} setML={setML} textarea />}

        {/* Botão traduzir */}
        {hasText && (
          <button className="btn btn-ghost btn-sm" style={{ marginBottom: 18 }}
            onClick={autoTranslate} disabled={translating}>
            {translating ? `🌐 ${t('translating')}` : `🌐 ${t('autoTranslate')}`}
          </button>
        )}

        <div className="row gap-12" style={{ marginTop: 8 }}>
          <button className="btn btn-danger" style={{ width: 'auto' }} onClick={onDelete}>
            {t('delete')}
          </button>
          <button className="btn btn-primary grow" onClick={() => onSave(draft)} disabled={!refValid}>
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  )
}

// Campo multilíngue: PT em destaque, EN/ES como revisão
function MLField({ label, field, draft, setML, textarea }) {
  const langs = [
    { code: 'pt', flag: '🇧🇷' },
    { code: 'en', flag: '🇺🇸' },
    { code: 'es', flag: '🇪🇸' },
  ]
  const Cmp = textarea ? 'textarea' : 'input'
  return (
    <div className="field">
      <label>{label}</label>
      <div className="stack gap-8">
        {langs.map((l) => (
          <div className="row gap-8" key={l.code} style={{ alignItems: 'flex-start' }}>
            <span style={{ fontSize: 18, paddingTop: 12, width: 24 }}>{l.flag}</span>
            <Cmp
              className={textarea ? 'textarea' : 'input'}
              value={draft[field]?.[l.code] || ''}
              onChange={(e) => setML(field, l.code, e.target.value)}
              placeholder={l.code === 'pt' ? 'Português…' : (l.code === 'en' ? 'English…' : 'Español…')}
              style={{ flex: 1 }}
              rows={textarea ? 3 : undefined}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// ABA 2 — GRUPOS
// ============================================================
function GroupsTab({ flash }) {
  const { t } = useT()
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)

  function load() {
    fetchGroups().then(setGroups).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(load, [])

  async function handleSave(g) {
    try {
      if (g.id) await updateGroup(g.id, { name: g.name, password: g.password })
      else await createGroup(g.name, g.password)
      flash(t('save'))
      setEditing(null)
      load()
    } catch { flash('Erro') }
  }

  async function handleDelete(g) {
    if (!window.confirm(t('deleteGroupConfirm'))) return
    try { await deleteGroup(g.id); flash(t('delete')); load() } catch { flash('Erro') }
  }

  if (loading) return <div className="center" style={{ padding: 60 }}><Spinner /></div>

  return (
    <div className="slide-up">
      <div className="stack gap-8" style={{ marginBottom: 16 }}>
        {groups.length === 0 && <p className="text-dim center" style={{ padding: 20 }}>{t('noGroups')}</p>}
        {groups.map((g) => (
          <div className="section-item" key={g.id}>
            <div className="section-num">{g.name.charAt(0)}</div>
            <div className="grow">
              <div style={{ fontWeight: 600 }}>{g.name}</div>
              <div className="text-faint" style={{ fontSize: 13 }}>
                {t('password')}: {g.password}
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" style={{ padding: '6px 10px' }} onClick={() => setEditing(g)}>{t('edit')}</button>
            <button className="btn btn-danger btn-sm" style={{ padding: '6px 10px' }} onClick={() => handleDelete(g)}>✕</button>
          </div>
        ))}
      </div>

      <button className="btn btn-ghost" onClick={() => setEditing({ name: '', password: '' })}>
        + {t('newGroup')}
      </button>

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <h3 style={{ marginBottom: 18, fontSize: 20 }}>
              {editing.id ? t('edit') : t('newGroup')}
            </h3>
            <div className="field">
              <label>{t('groupName')}</label>
              <input className="input" value={editing.name} autoFocus
                onChange={(e) => setEditing((g) => ({ ...g, name: e.target.value }))}
                placeholder="Louver Jovens" />
            </div>
            <div className="field">
              <label>{t('groupPassword')}</label>
              <input className="input" value={editing.password}
                onChange={(e) => setEditing((g) => ({ ...g, password: e.target.value }))}
                placeholder="••••" />
            </div>
            <div className="row gap-12" style={{ marginTop: 8 }}>
              <button className="btn btn-ghost" onClick={() => setEditing(null)}>{t('cancel')}</button>
              <button className="btn btn-primary grow"
                disabled={!editing.name || !editing.password}
                onClick={() => handleSave(editing)}>
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
