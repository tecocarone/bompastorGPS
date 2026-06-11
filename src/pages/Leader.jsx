import { useState, useEffect, useRef, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { useT } from '../i18n'
import { Brand, WavesBackground, LanguageSelect, Spinner } from '../components/Brand'
import SlideView from '../components/SlideView'
import { createSession, makeRoomCode } from '../lib/session'
import { fetchActiveDiscussion, fetchGroups } from '../lib/data'

// Fases do líder: 'lobby' (QR + esperando) -> 'live' (controlando slides)
export default function Leader() {
  const { groupId } = useParams()
  const navigate = useNavigate()
  const { t, lang } = useT()

  const [discussion, setDiscussion] = useState(null)
  const [loading, setLoading] = useState(true)
  const [group, setGroup] = useState(null)
  const [phase, setPhase] = useState('lobby')
  const [slideIndex, setSlideIndex] = useState(0)
  const [participants, setParticipants] = useState(0)
  const [pollAnswers, setPollAnswers] = useState({})
  const sessionRef = useRef(null)

  // código de sala estável durante a vida do componente
  const roomCode = useMemo(() => makeRoomCode(), [])
  const joinUrl = `${window.location.origin}/sala/${roomCode}`

  useEffect(() => {
    Promise.all([fetchActiveDiscussion(), fetchGroups()])
      .then(([disc, groups]) => {
        setDiscussion(disc)
        setGroup(groups.find((g) => g.id === groupId) || null)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [groupId])

  // abre a sessão como líder
  useEffect(() => {
    const session = createSession(roomCode, 'leader')
    sessionRef.current = session
    session.onPresence((count) => setParticipants(count))
    session.onAnswer(({ sectionId, text }) => {
      setPollAnswers((prev) => ({
        ...prev,
        [sectionId]: [...(prev[sectionId] || []), text],
      }))
    })
    return () => session.leave()
  }, [roomCode])

  // sempre que o estado muda, transmite para os participantes
  function broadcast(next) {
    const state = {
      started: phase === 'live',
      ended: false,
      slideIndex,
      groupName: group?.name || '',
      ...next,
    }
    sessionRef.current?.setState(state)
  }

  const sections = discussion?.sections || []

  function startGps() {
    setPhase('live')
    setSlideIndex(0)
    sessionRef.current?.setState({
      started: true, ended: false, slideIndex: 0, groupName: group?.name || '',
    })
  }

  function go(delta) {
    const next = Math.max(0, Math.min(sections.length - 1, slideIndex + delta))
    setSlideIndex(next)
    sessionRef.current?.setState({
      started: true, ended: false, slideIndex: next, groupName: group?.name || '',
    })
  }

  function endGps() {
    if (!window.confirm(t('endGpsConfirm'))) return
    sessionRef.current?.setState({
      started: true, ended: true, slideIndex, groupName: group?.name || '',
    })
    navigate('/')
  }

  if (loading) {
    return (
      <div className="page"><WavesBackground />
        <div className="container center grow stack"><Spinner /></div>
      </div>
    )
  }

  if (!discussion) {
    return (
      <div className="page"><WavesBackground />
        <div className="topbar"><Brand size={36} /><LanguageSelect compact /></div>
        <div className="container center grow stack" style={{ gap: 16 }}>
          <Brand size={64} showName={false} />
          <h2 className="slide-title" style={{ textAlign: 'center' }}>{t('noActiveDiscussion')}</h2>
          <button className="btn btn-ghost" style={{ width: 'auto' }} onClick={() => navigate('/')}>
            ← {t('back')}
          </button>
        </div>
      </div>
    )
  }

  // ---- Fase lobby: QR + iniciar ----
  if (phase === 'lobby') {
    return (
      <div className="page">
        <WavesBackground />
        <div className="topbar">
          <Brand size={36} subtitle={group?.name} />
          <LanguageSelect compact />
        </div>
        <div className="container center grow stack slide-up">
          <div className="eyebrow" style={{ marginBottom: 18 }}>{t('scanToJoin')}</div>

          <div className="qr-frame">
            <QRCodeSVG value={joinUrl} size={220} level="M" fgColor="#101216" bgColor="#ffffff" />
          </div>

          <div className="row gap-8" style={{ marginTop: 22 }}>
            <span className="pill pill-blue">
              <span className="count-badge">{participants}</span>&nbsp;{t('participantsConnected')}
            </span>
          </div>

          <p className="text-faint" style={{ marginTop: 14, fontSize: 13, wordBreak: 'break-all', textAlign: 'center' }}>
            {joinUrl}
          </p>

          <button className="btn btn-primary mt-auto" onClick={startGps} style={{ marginTop: 32 }}>
            ▶ {t('startGps')}
          </button>
        </div>
      </div>
    )
  }

  // ---- Fase live: controle de slides ----
  const currentSection = sections[slideIndex]
  return (
    <div className="page">
      <WavesBackground />
      <div className="topbar">
        <Brand size={32} subtitle={group?.name} />
        <div className="row gap-8">
          <span className="pill pill-blue">
            <span className="count-badge">{participants}</span>&nbsp;👥
          </span>
          <LanguageSelect compact />
        </div>
      </div>

      <div className="progress">
        {sections.map((s, i) => (
          <div key={s.id}
            className={`seg ${i < slideIndex ? 'done' : ''} ${i === slideIndex ? 'current' : ''}`} />
        ))}
      </div>

      <div className="container grow stack">
        <SlideView
          section={currentSection}
          lang={lang}
          pollAnswers={pollAnswers[currentSection?.id] || []}
        />
        <p className="text-faint center" style={{ fontSize: 13 }}>
          {slideIndex + 1} {t('slideOf')} {sections.length}
        </p>
      </div>

      <div className="leader-controls">
        <button className="btn btn-ghost" onClick={() => go(-1)} disabled={slideIndex === 0}>
          ← {t('previousSlide')}
        </button>
        {slideIndex < sections.length - 1 ? (
          <button className="btn btn-primary" onClick={() => go(1)}>
            {t('nextSlide')} →
          </button>
        ) : (
          <button className="btn btn-primary" onClick={endGps}>
            {t('endGps')}
          </button>
        )}
      </div>
    </div>
  )
}
