const PatternOverlay = ({ pattern = 'arch', accent = '#E0B56B' }) => {
  switch (pattern) {
    case 'grid':
      return (
        <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 200 280" fill="none">
          <defs>
            <pattern id="gridPat" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" stroke={accent} strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="200" height="280" fill="url(#gridPat)" />
          <circle cx="100" cy="140" r="48" stroke={accent} strokeWidth="1.2" />
          <circle cx="100" cy="140" r="24" stroke={accent} strokeWidth="0.8" />
        </svg>
      );
    case 'rings':
      return (
        <svg className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 200 280" fill="none">
          <circle cx="145" cy="85" r="72" stroke={accent} strokeWidth="1" />
          <circle cx="145" cy="85" r="52" stroke={accent} strokeWidth="0.8" />
          <circle cx="145" cy="85" r="30" stroke={accent} strokeWidth="0.8" />
          <circle cx="55" cy="215" r="56" stroke={accent} strokeWidth="0.8" strokeDasharray="4 4" />
        </svg>
      );
    case 'waves':
      return (
        <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 200 280" fill="none">
          {[40, 68, 96, 124, 152, 180, 208].map((y) => (
            <path
              key={y}
              d={`M 0 ${y} Q 50 ${y - 18}, 100 ${y} T 200 ${y}`}
              stroke={accent}
              strokeWidth="1"
              fill="none"
            />
          ))}
        </svg>
      );
    case 'botanical':
      return (
        <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 200 280" fill="none">
          <path d="M100 260 C100 190, 100 130, 120 60" stroke={accent} strokeWidth="1.3" />
          <path d="M102 200 C135 190, 150 165, 130 148 C115 160, 104 180, 102 200 Z" stroke={accent} strokeWidth="1" />
          <path d="M103 155 C72 145, 58 120, 78 104 C92 115, 102 135, 103 155 Z" stroke={accent} strokeWidth="1" />
          <path d="M110 110 C140 100, 152 76, 134 62 C120 74, 112 92, 110 110 Z" stroke={accent} strokeWidth="1" />
        </svg>
      );
    case 'prism':
      return (
        <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 200 280" fill="none">
          <polygon points="100,45 165,170 35,170" stroke={accent} strokeWidth="1.2" />
          <polygon points="100,82 145,165 55,165" stroke={accent} strokeWidth="0.8" />
          <line x1="100" y1="20" x2="100" y2="260" stroke={accent} strokeWidth="0.6" strokeDasharray="3 4" />
        </svg>
      );
    case 'arch':
    default:
      return (
        <svg className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 200 280" fill="none">
          <path d="M36 250 V120 C36 68, 164 68, 164 120 V250" stroke={accent} strokeWidth="1.2" />
          <path d="M52 250 V126 C52 86, 148 86, 148 126 V250" stroke={accent} strokeWidth="0.8" />
          <circle cx="100" cy="112" r="14" stroke={accent} strokeWidth="1" />
        </svg>
      );
  }
};

const BookCover3D = ({ book, size = 'md', rankBadge = null, className = '' }) => {
  const theme = book?.coverTheme || {
    bgFrom: '#1E3A34',
    bgTo: '#0F1F1C',
    accent: '#E0B56B',
    pattern: 'arch',
  };

  const sizes = {
    xs: 'w-14 h-20 rounded-r-md rounded-l-sm',
    sm: 'w-28 h-40 rounded-r-lg rounded-l-sm',
    md: 'w-full aspect-[3/4.2] rounded-r-xl rounded-l-sm',
    lg: 'w-52 sm:w-60 aspect-[3/4.2] rounded-r-xl rounded-l-sm',
  };

  const compact = size === 'xs' || size === 'sm';

  return (
    <div className={`book-perspective relative ${className}`}>
      <div
        className={`book-3d-hover relative overflow-hidden shadow-[0_14px_28px_-10px_rgba(20,22,25,0.45)] border border-white/10 select-none ${sizes[size]}`}
        style={{
          background: `linear-gradient(150deg, ${theme.bgFrom} 0%, ${theme.bgTo} 100%)`,
        }}
      >
        {/* Hardcover Spine */}
        <div className="book-spine-shadow absolute inset-y-0 left-0 w-full pointer-events-none z-10" />

        {/* Geometric / Editorial Artwork */}
        <PatternOverlay pattern={theme.pattern} accent={theme.accent} />

        {/* Rank Ribbon Badge (used in Top 10) */}
        {rankBadge && (
          <div
            className="absolute top-0 right-3 z-20 px-2 py-1 text-[11px] font-bold tracking-wide shadow-md rounded-b-md"
            style={{ backgroundColor: theme.accent, color: '#16161A' }}
          >
            #{rankBadge}
          </div>
        )}

        {/* Cover Typography */}
        <div className={`relative z-10 flex h-full flex-col justify-between ${compact ? 'p-2.5 pl-3.5' : 'p-5 pl-6'}`}>
          <div className="flex items-center justify-between gap-2">
            {!compact && (
              <span
                className="text-[10px] font-semibold uppercase tracking-[0.18em] opacity-90 truncate"
                style={{ color: theme.accent }}
              >
                {book?.category}
              </span>
            )}
          </div>

          <div className="my-auto">
            <div
              className={`${compact ? 'w-4 mb-1.5' : 'w-8 mb-3'} h-[1.5px] opacity-80`}
              style={{ backgroundColor: theme.accent }}
            />
            <h3
              className={`font-display font-semibold leading-tight text-white drop-shadow-sm line-clamp-3 ${
                size === 'xs'
                  ? 'text-[9px]'
                  : size === 'sm'
                  ? 'text-xs'
                  : 'text-base sm:text-lg'
              }`}
            >
              {book?.title}
            </h3>
            {!compact && book?.subtitle && (
              <p className="mt-1.5 text-[11px] leading-snug text-white/70 line-clamp-2">
                {book.subtitle}
              </p>
            )}
          </div>

          {!compact && (
            <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-white/85 truncate">
                {book?.author}
              </span>
              <span
                className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/25"
                style={{ color: theme.accent }}
              >
                {book?.pageCount || book?.pages?.length || 10}p
              </span>
            </div>
          )}
        </div>

        {/* Simulated right-edge paper thickness */}
        <div className="absolute inset-y-1 right-0 w-[3px] bg-gradient-to-l from-vellum-100/70 to-transparent pointer-events-none" />
      </div>
    </div>
  );
};

export default BookCover3D;
