import { useState, useEffect } from 'react'
import { useT } from '../i18n'
import { getVerseText } from '../lib/bible'
import { Spinner } from './Brand'

// Pega o texto no idioma atual de um campo {pt,en,es}, com fallback pra pt.
function pick(field, lang) {
  if (!field) return ''
  return field[lang] || field.pt || ''
}

// Renderiza um único slide conforme o tipo.
// Props: section, lang, isLeader, pollAnswers (array), onSendAnswer, answerSent
export default function SlideView({ section, lang, pollAnswers = [], onSendAnswer, answerSent }) {
  const { t } = useT()
  const [verse, setVerse] = useState(null)
  const [verseLoading, setVerseLoading] = useState(false)
  const [verseError, setVerseError] = useState(false)
  const [answer, setAnswer] = useState('')

  // Busca o versículo quando o slide é do tipo verse/cover com referência
  useEffect(() => {
    const ref = section?.reference
    const needsVerse = (section?.type === 'verse' || section?.type === 'cover') && ref
    if (!needsVerse) {
      setVerse(null)
      return
    }
    let cancelled = false
    setVerseLoading(true)
    setVerseError(false)
    // First try the configured bible service (getVerseText).
    // If it returns null (CDN blocked or version missing), try a public fallback (bible-api.com).
    getVerseText(ref, lang)
      .then(async (res) => {
        if (cancelled) return
        if (res) {
          setVerse(res)
        } else {
          // Fallback to bible-api.com (English World English Bible) — better than nothing.
          try {
            const fb = await fetch(`https://bible-api.com/${encodeURIComponent(ref)}`)
            if (!fb.ok) throw new Error('fallback fetch failed')
            const j = await fb.json()
            if (cancelled) return
            if (j && j.text) {
              setVerse({ text: j.text.trim(), version: (j.translation_name || j.translation_id || '').toUpperCase() })
              return
            }
            setVerseError(true)
          } catch (e) {
            if (!cancelled) setVerseError(true)
          }
        }
      })
      .catch(async () => {
        if (cancelled) return
        // If primary service fails, still try fallback
        try {
          const fb = await fetch(`https://bible-api.com/${encodeURIComponent(ref)}`)
          if (!fb.ok) throw new Error('fallback fetch failed')
          const j = await fb.json()
          if (cancelled) return
          if (j && j.text) {
            setVerse({ text: j.text.trim(), version: (j.translation_name || j.translation_id || '').toUpperCase() })
            return
          }
          setVerseError(true)
        } catch (e) {
          if (!cancelled) setVerseError(true)
        }
      })
      .finally(() => !cancelled && setVerseLoading(false))
    return () => { cancelled = true }
  }, [section?.reference, section?.type, lang])

  if (!section) return null

  const title = pick(section.title, lang)
  const body = pick(section.body, lang)

  // Kicker (rótulo do tipo) por seção
  const kickers = {
    cover: '',
    poll: title || t('typePoll'),
    text: title,
    question: title || t('typeQuestion'),
    challenge: title || t('typeChallenge'),
    verse: title || t('baseText'),
  }

  return (
    <div className="slide-stage fade-in" key={section.id}>
      {section.type === 'cover' && (
        <div className="slide-up">
          <div className="slide-kicker">{t('weeklyDiscussion')}</div>
          <h1 className="display" style={{ marginBottom: 24 }}>{title}</h1>
          {section.reference && (
            <VerseBlock
              verse={verse} loading={verseLoading} error={verseError}
              reference={section.reference}
            />
          )}
        </div>
      )}

      {section.type === 'text' && (
        <div className="slide-up">
          {kickers.text && <div className="slide-kicker">{kickers.text}</div>}
          <p className="slide-body">{body}</p>
        </div>
      )}

      {section.type === 'question' && (
        <div className="slide-up">
          <div className="slide-kicker">{kickers.question}</div>
          <h2 className="slide-title">{body}</h2>
        </div>
      )}

      {section.type === 'challenge' && (
        <div className="slide-up">
          <div className="slide-kicker">{kickers.challenge}</div>
          <p className="slide-body">{body}</p>
        </div>
      )}

      {section.type === 'verse' && (
        <div className="slide-up">
          <div className="slide-kicker">{kickers.verse}</div>
          <VerseBlock
            verse={verse} loading={verseLoading} error={verseError}
            reference={section.reference}
          />
        </div>
      )}

      {section.type === 'poll' && (
        <div className="slide-up">
          <div className="slide-kicker">{t('typePoll')}</div>
          <h2 className="slide-title">{pick(section.prompt, lang)}</h2>

          {/* Campo de resposta (só participante tem onSendAnswer) */}
          {onSendAnswer && !answerSent && (
            <div className="row gap-8" style={{ marginTop: 8 }}>
              <input
                className="input"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={t('yourAnswer')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && answer.trim()) {
                    onSendAnswer(answer.trim()); setAnswer('')
                  }
                }}
              />
              <button
                className="btn btn-primary btn-sm"
                style={{ width: 'auto', whiteSpace: 'nowrap' }}
                disabled={!answer.trim()}
                onClick={() => { onSendAnswer(answer.trim()); setAnswer('') }}
              >
                {t('sendAnswer')}
              </button>
            </div>
          )}
          {onSendAnswer && answerSent && (
            <div className="pill pill-blue" style={{ marginTop: 8 }}>✓ {t('answerSent')}</div>
          )}

          {/* Respostas anônimas aparecendo ao vivo */}
          {pollAnswers.length > 0 ? (
            <div className="poll-answers">
              {pollAnswers.map((a, i) => (
                <span className="poll-chip" key={i}>{a}</span>
              ))}
            </div>
          ) : (
            <p className="text-faint" style={{ marginTop: 24, fontSize: 15 }}>
              {t('answersAppearHere')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function VerseBlock({ verse, loading, error, reference }) {
  if (loading) {
    return (
      <div className="row gap-12" style={{ color: 'var(--text-dim)' }}>
        <Spinner size={28} /> <span>{reference}</span>
      </div>
    )
  }
  // Em caso de erro, mostramos ao menos a referência (a leitura é feita na Bíblia física)
  if (error || !verse) {
    return (
      <div className="slide-verse">
        <span className="slide-verse-ref" style={{ marginTop: 0, fontStyle: 'normal' }}>
          {reference}
        </span>
      </div>
    )
  }
  return (
    <blockquote className="slide-verse">
      "{verse.text}"
      <div className="slide-verse-ref">{reference} · {verse.version}</div>
    </blockquote>
  )
}
