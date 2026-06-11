import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '../i18n'
import { Brand, WavesBackground, LanguageSelect, Spinner } from '../components/Brand'
import { fetchGroups, checkGroupPassword } from '../lib/data'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export default function Login() {
  const { t } = useT()
  const navigate = useNavigate()
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null) // {type:'admin'} | {type:'group', group}
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    fetchGroups()
      .then(setGroups)
      .catch(() => setGroups([]))
      .finally(() => setLoading(false))
  }, [])

  async function handleEnter() {
    setError('')
    setChecking(true)
    try {
      if (selected.type === 'admin') {
        const ok = await checkAdminPassword(password)
        if (ok) navigate('/admin')
        else setError(t('wrongPassword'))
      } else {
        const ok = await checkGroupPassword(selected.group.id, password)
        if (ok) navigate(`/leader/${selected.group.id}`)
        else setError(t('wrongPassword'))
      }
    } catch {
      setError(t('wrongPassword'))
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="page">
      <WavesBackground />
      <div className="topbar">
        <Brand size={36} />
        <LanguageSelect compact />
      </div>

      <div className="container">
        {!selected ? (
          <>
            <div className="slide-up" style={{ marginBottom: 28 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>{t('appSubtitle')}</div>
              <h1 className="display">{t('selectAccess')}</h1>
              <p className="text-dim" style={{ marginTop: 12, fontSize: 16 }}>
                {t('loginSubtitle')}
              </p>
            </div>

            {loading ? (
              <div className="grow center stack"><Spinner /></div>
            ) : (
              <div className="stack gap-12 stagger">
                {/* Admin geral */}
                <button
                  className="card card-tap row between"
                  onClick={() => { setSelected({ type: 'admin' }); setPassword(''); setError('') }}
                  style={{ textAlign: 'left' }}
                >
                  <div className="row gap-12">
                    <div className="section-num" style={{ width: 38, height: 38 }}>★</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 17 }}>{t('generalAdmin')}</div>
                      <div className="text-faint" style={{ fontSize: 13 }}>{t('adminAccess')}</div>
                    </div>
                  </div>
                  <span className="text-faint" style={{ fontSize: 20 }}>→</span>
                </button>

                {/* Grupos */}
                {groups.map((g) => (
                  <button
                    key={g.id}
                    className="card card-tap row between"
                    onClick={() => { setSelected({ type: 'group', group: g }); setPassword(''); setError('') }}
                    style={{ textAlign: 'left' }}
                  >
                    <div className="row gap-12">
                      <div className="section-num" style={{ width: 38, height: 38 }}>
                        {g.name.charAt(0)}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 17 }}>{g.name}</div>
                    </div>
                    <span className="text-faint" style={{ fontSize: 20 }}>→</span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="slide-up grow stack">
            <button
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'flex-start', marginBottom: 24 }}
              onClick={() => { setSelected(null); setError('') }}
            >
              ← {t('back')}
            </button>

            <div style={{ marginBottom: 28 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>
                {selected.type === 'admin' ? t('adminAccess') : t('leaderOf')}
              </div>
              <h1 className="display">
                {selected.type === 'admin' ? t('generalAdmin') : selected.group.name}
              </h1>
            </div>

            <div className="field">
              <label>{t('password')}</label>
              <input
                className="input"
                type="password"
                value={password}
                autoFocus
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && password && handleEnter()}
                placeholder="••••••"
              />
              {error && (
                <div style={{ color: '#ff6b6b', fontSize: 14, marginTop: 8 }}>{error}</div>
              )}
            </div>

            <button
              className="btn btn-primary mt-auto"
              disabled={!password || checking}
              onClick={handleEnter}
            >
              {checking ? t('loading') : t('enter')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// Verifica a senha do admin (banco ou mock)
async function checkAdminPassword(password) {
  if (!isSupabaseConfigured) return password === 'bompastor'
  const { data, error } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', 'admin_password')
    .maybeSingle()
  if (error || !data) return password === 'bompastor'
  return data.value === password
}
