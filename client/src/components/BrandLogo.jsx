const BrandLogo = ({ size = 'md', onDark = false, showSubtitle = true }) => {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  const titleSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 group">
      <img
        src="/vellum-logo.svg"
        alt="Vellum Digital Library Logo"
        className={`${iconSizes[size]} rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105`}
      />
      <div className="leading-none">
        <span
          className={`font-display font-bold tracking-tight ${titleSizes[size]} ${
            onDark ? 'text-white' : 'text-ink-900'
          }`}
        >
          Vellum
        </span>
        {showSubtitle && (
          <span
            className={`block text-[10px] font-semibold uppercase tracking-[0.18em] ${
              onDark ? 'text-vellum-300' : 'text-ink-500'
            }`}
          >
            Digital Library
          </span>
        )}
      </div>
    </div>
  );
};

export default BrandLogo;
