// Komponen visual placeholder untuk perangkat Handy Talky (HT).
// Dipakai di Hero dan Kartu Produk agar tampilan rapi tanpa mengarang foto produk asli.

type HTVisualPlaceholderProps = {
  variant?: 'hero' | 'card-1' | 'card-2'
  label?: string
}

export default function HTVisualPlaceholder({
  variant = 'hero',
  label,
}: HTVisualPlaceholderProps) {
  const isHero = variant === 'hero'
  const isCardTwo = variant === 'card-2'

  return (
    <div
      className={`relative flex flex-col items-center justify-center select-none ${
        isHero ? 'w-full py-6' : 'w-full h-56 bg-[#F5F6F4] rounded-xl border border-gray-200/80'
      }`}
    >
      {/* Latar gelombang sinyal dekoratif */}
      <div
        className={`relative flex items-center justify-center ${
          isHero ? 'w-64 h-64 sm:w-72 sm:h-72' : 'w-40 h-40'
        }`}
      >
        <div
          className={`absolute inset-0 rounded-full border ${
            isHero ? 'border-white/15' : 'border-[#173D2D]/10'
          }`}
        />
        <div
          className={`absolute inset-5 rounded-full border border-dashed ${
            isHero ? 'border-[#FF791A]/35' : 'border-[#FF791A]/30'
          }`}
        />

        {/* Ilustrasi perangkat Handy Talky */}
        <svg
          viewBox="0 0 180 240"
          className={isHero ? 'w-44 h-56 sm:w-48 sm:h-60 drop-shadow-2xl' : 'w-28 h-36 drop-shadow-md'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label={label ?? 'Placeholder visual perangkat Handy Talky'}
        >
          {/* Antena */}
          <rect x="52" y="12" width="12" height="58" rx="6" fill={isHero ? '#0F291E' : '#173D2D'} />
          <rect x="54" y="14" width="4" height="50" rx="2" fill="white" fillOpacity="0.12" />

          {/* Knob atas */}
          <rect x="86" y="48" width="16" height="20" rx="3" fill="#2A3430" />
          <rect x="108" y="52" width="14" height="16" rx="3" fill="#FF791A" />

          {/* Bodi utama HT */}
          <rect
            x="40"
            y="64"
            width="96"
            height="156"
            rx="18"
            fill={isCardTwo ? '#1F2937' : '#173D2D'}
            stroke={isHero ? 'rgba(255,255,255,0.22)' : '#0F291E'}
            strokeWidth="3"
          />

          {/* Tombol PTT samping */}
          <rect x="33" y="88" width="7" height="38" rx="3.5" fill="#FF791A" />

          {/* Layar / status panel */}
          <rect x="54" y="82" width="68" height="36" rx="8" fill="#0D2219" />
          <rect x="60" y="90" width="32" height="6" rx="3" fill="#FF791A" fillOpacity="0.85" />
          <rect x="60" y="102" width="52" height="5" rx="2.5" fill="white" fillOpacity="0.35" />

          {/* Speaker grille */}
          <g fill="white" fillOpacity={isHero ? '0.28' : '0.25'}>
            <rect x="58" y="132" width="60" height="5" rx="2.5" />
            <rect x="58" y="143" width="60" height="5" rx="2.5" />
            <rect x="58" y="154" width="60" height="5" rx="2.5" />
            <rect x="58" y="165" width="60" height="5" rx="2.5" />
          </g>

          {/* Tombol kontrol bawah */}
          <circle cx="70" cy="192" r="7" fill="white" fillOpacity="0.16" />
          <circle cx="88" cy="192" r="9" fill="#FF791A" />
          <circle cx="106" cy="192" r="7" fill="white" fillOpacity="0.16" />

          {/* Gelombang sinyal */}
          <path
            d="M144 38C152 46 156 56 156 68"
            stroke="#FF791A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M154 26C166 38 172 52 172 68"
            stroke="#FF791A"
            strokeOpacity="0.55"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Label placeholder yang jujur & jelas */}
      <span
        className={`mt-2 text-[11px] font-medium px-3 py-1 rounded-full ${
          isHero
            ? 'bg-white/10 text-white/80 border border-white/15'
            : 'bg-white text-gray-500 border border-gray-200'
        }`}
      >
        {label ?? 'Placeholder Visual Produk HT'}
      </span>
    </div>
  )
}
