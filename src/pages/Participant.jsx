import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useT, LANGUAGES } from '../i18n'
import { Brand, WavesBackground, Spinner } from '../components/Brand'
import SlideView from '../components/SlideView'
import { createSession } from '../lib/session'
import { fetchActiveDiscussion } from '../lib/data'

// Estados da sala: 'lang' (escolhendo idioma) -> 'waiting' -> 'live' -> 'ended'
export default function Participant() {
  const { roomCode } = useParams()
  const { t, lang, setLang } = useT()
  const [phase, setPhase] = useState('lang')
  const [discussion, setDiscussion] = useState(null)
  const [roomState, setRoomState] = useState({ started: false, ended: false, slideIndex: 0 })
  const [groupName, setGroupName] = useState('')
  const [pollAnswers, setPollAnswers] = useState({}) // { sectionId: [respostas] }
  const [answeredPolls, setAnsweredPolls] = useState({}) // { sectionId: true }
  const sessionRef = useRef(null)

  // Carrega a discussão ativa
  useEffect(() => {
    fetchActiveDiscussion().then(setDiscussion).catch(() => {})
  }, [])

  // Conecta na sessão ao vivo quando passa da escolha de idioma
  useEffect(() => {
    if (phase === 'lang') return
    const session = createSession(roomCode, 'participant')
    sessionRef.current = session

    session.onState((state) => {
      setRoomState(state)
      if (state.groupName) setGroupName(state.groupName)
      if (state.ended) setPhase('ended')
      else if (state.started) setPhase('live')
      else setPhase('waiting')
    })

    session.onAnswer(({ sectionId, text }) => {
      setPollAnswers((prev) => ({
        ...prev,
        [sectionId]: [...(prev[sectionId] || []), text],
      }))
    })

    return () => session.leave()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase !== 'lang', roomCode])

  function sendAnswer(sectionId, text) {
    sessionRef.current?.sendAnswer({ sectionId, text })
    setAnsweredPolls((prev) => ({ ...prev, [sectionId]: true }))
    // mostra a própria resposta imediatamente também
    setPollAnswers((prev) => ({
      ...prev,
      [sectionId]: [...(prev[sectionId] || []), text],
    }))
  }

  const sections = discussion?.sections || []
  const currentSection = sections[roomState.slideIndex] || null

  // ---- Tela 1: escolha de idioma ----
  if (phase === 'lang') {
    return (
      <div className="page">
        <WavesBackground />
        <div className="topbar"><Brand size={36} /></div>
        <div className="container center grow stack slide-up">
          <div style={{ marginBottom: 32, textAlign: 'center' }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>{t('appSubtitle')}</div>
            <h1 className="display">{t('chooseLanguage')}</h1>
          </div>
          <div className="stack gap-12" style={{ width: '100%' }}>
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                className="card card-tap row between"
                onClick={() => { setLang(l.code); setPhase('waiting') }}
                style={{ textAlign: 'left' }}
              >
                <div className="row gap-12">
                  <span style={{ fontSize: 26 }}>{l.flag}</span>
                  <span style={{ fontWeight: 700, fontSize: 18 }}>{l.label}</span>
                </div>
                <span className="text-faint" style={{ fontSize: 20 }}>→</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ---- Tela 2: sala de espera ----
  if (phase === 'waiting') {
    return (
      <div className="page">
        <WavesBackground />
        <div className="topbar">
          <Brand size={36} />
          <LangPills lang={lang} setLang={setLang} />
        </div>
        <div className="container center grow stack">
          <div className="pill pill-blue" style={{ marginBottom: 'auto', marginTop: 8 }}>
            {groupName || t('waitingRoom')}
          </div>
          <div className="center stack slide-up" style={{ gap: 28 }}>
            <Spinner size={64} />
            <div style={{ textAlign: 'center' }}>
              <h1 className="slide-title" style={{ marginBottom: 8 }}>{t('waitingToStart')}</h1>
              <p className="text-dim" style={{ fontSize: 16 }}>{t('waitingDetail')}</p>
            </div>
          </div>
          <div style={{ marginTop: 'auto' }} />
        </div>
      </div>
    )
  }

  // ---- Tela 4: GPS encerrado ----
  if (phase === 'ended') {
    return (
      <div className="page">
        <WavesBackground />
        <div className="topbar"><Brand size={36} /></div>
        <div className="container center grow stack slide-up">
          <div className="center stack" style={{ gap: 16, margin: 'auto' }}>
            <Brand size={72} showName={false} />
            <h1 className="display" style={{ textAlign: 'center' }}>{t('gpsEnded')}</h1>
            <p className="text-dim" style={{ fontSize: 17, textAlign: 'center' }}>
              {t('gpsEndedDetail')}
            </p>
          </div>
        </div>
      </div>
    )
  }

  // ---- Tela 3: ao vivo (slide atual) ----
  return (
    <div className="page">
      <WavesBackground />
      <div className="topbar">
        <Brand size={32} />
        <div className="row gap-8">
          <span className="pill pill-live"><span className="dot" />{t('gpsInProgress')}</span>
          <LangPills lang={lang} setLang={setLang} />
        </div>
      </div>

      {sections.length > 0 && (
        <div className="progress">
          {sections.map((s, i) => (
            <div
              key={s.id}
              className={`seg ${i < roomState.slideIndex ? 'done' : ''} ${i === roomState.slideIndex ? 'current' : ''}`}
            />
          ))}
        </div>
      )}

      <div className="container grow stack">
        {currentSection ? (
          <SlideView
            section={currentSection}
            lang={lang}
            pollAnswers={pollAnswers[currentSection.id] || []}
            onSendAnswer={
              currentSection.type === 'poll'
                ? (text) => sendAnswer(currentSection.id, text)
                : undefined
            }
            answerSent={!!answeredPolls[currentSection.id]}
          />
        ) : (
          <div className="center grow stack" style={{ gap: 16 }}>
            <Spinner />
            <p className="text-dim">{t('waitingForLeader')}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// Pílulas pequenas pra trocar idioma durante a sessão
function LangPills({ lang, setLang }) {
  return (
    <div className="row gap-8">
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          className="pill"
          style={{
            background: lang === l.code ? 'var(--blue)' : 'var(--surface-2)',
            color: lang === l.code ? '#fff' : 'var(--text-dim)',
            border: '1px solid var(--border)',
            cursor: 'pointer',
            fontSize: 16,
            padding: '5px 9px',
          }}
          aria-label={l.label}
        >
          {l.flag}
        </button>
      ))}
    </div>
  )
}
