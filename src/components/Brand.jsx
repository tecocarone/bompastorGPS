import { LANGUAGES, useT } from '../i18n'

// Símbolo da Bom Pastor: gota/chama com a cruz e a forma "ID/BP" interna.
// Reconstruído como SVG vetorial a partir do manual de marca.
export function BrandMark({ size = 40, color = '#0033FF' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Gota / chama externa */}
      <path
        d="M50 4 C50 4 38 24 38 24 C18 40 8 58 8 76 C8 100 27 116 50 116 C73 116 92 100 92 76 C92 54 78 34 60 20 C56 14 50 4 50 4 Z"
        fill={color}
      />
      {/* Recorte interno: cruz (haste vertical) + círculo "D" formando ID/BP */}
      <g fill={color === '#0033FF' ? '#101216' : '#0033FF'}>
        {/* Haste da cruz / "I" */}
        <rect x="34" y="44" width="11" height="50" rx="2" />
        {/* Braço da cruz */}
        <rect x="26" y="50" width="27" height="10" rx="2" />
        {/* Curva do "D"/"P" */}
        <path
          d="M52 50 C70 50 78 60 78 72 C78 84 70 94 54 94 L54 82 C62 82 66 78 66 72 C66 66 62 62 54 62 L52 62 Z"
        />
      </g>
    </svg>
  )
}

export function Brand({ size = 40, showName = true, subtitle }) {
  return (
    <div className="brand">
      <BrandMark size={size} />
      {showName && (
        <div className="brand-name">
          Bom Pastor
          {subtitle && <small>{subtitle}</small>}
        </div>
      )}
    </div>
  )
}

// Spinner com a estética da marca (anel azul girando)
export function Spinner({ size = 56 }) {
  return (
    <div className="spinner" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
        <circle cx="28" cy="28" r="24" stroke="rgba(141,157,235,0.18)" strokeWidth="4" />
        <path
          d="M28 4 a24 24 0 0 1 24 24"
          stroke="#0033FF"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

// Seletor de idioma (dropdown nativo estilizado)
export function LanguageSelect({ compact = false }) {
  const { lang, setLang } = useT()
  const current = LANGUAGES.find((l) => l.code === lang)
  return (
    <label className="lang-select" style={{ position: 'relative' }}>
      <span aria-hidden="true">{current?.flag}</span>
      {!compact && <span>{current?.label}</span>}
      <span aria-hidden="true" style={{ color: 'var(--text-faint)' }}>▾</span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          cursor: 'pointer',
          fontSize: 16,
        }}
        aria-label="Idioma"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.flag} {l.label}
          </option>
        ))}
      </select>
    </label>
  )
}

// Fundo animado com ondas concêntricas
export function WavesBackground() {
  return <div className="bg-waves" aria-hidden="true" />
}

// Toast simples
export function Toast({ message }) {
  if (!message) return null
  return <div className="toast">{message}</div>
}
