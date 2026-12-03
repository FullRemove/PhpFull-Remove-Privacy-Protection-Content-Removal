export const OFFICIAL_LOGO_SRC =
  '/assets/aistudio/Full_Remove_Digital_Protection_Logo_28eec57d.png';

interface BrandLogoMarkProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  label?: string;
}

export function BrandLogoMark({
  size = 'md',
  tone = 'light',
  label,
}: BrandLogoMarkProps) {
  const isDark = tone === 'dark';

  const iconBox =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-10 w-10 rounded-xl'
        : 'h-9 w-9 rounded-[10px]';

  const svgSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';
  const wordmarkSize =
    size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-[19px]' : 'text-[16px]';

  const showSubtitle = Boolean(label && label !== 'Full Remove');

  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap select-none">
      <span
        className={`${iconBox} relative flex shrink-0 items-center justify-center ${
          isDark
            ? 'border border-white/15 bg-[#0D192D] text-[#7DD3FC]'
            : 'bg-[#081121] text-white shadow-[0_6px_16px_-8px_rgba(8,17,33,0.45)]'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={svgSize}
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 2.75L4.75 5.65V11.35C4.75 16.05 7.82 20.18 12 21.35C16.18 20.18 19.25 16.05 19.25 11.35V5.65L12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M8.75 12.1L11.05 14.35L15.6 9.65"
            stroke={isDark ? '#38BDF8' : '#7DD3FC'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <span className="flex flex-col leading-none text-start">
        <span
          className={`font-display ${wordmarkSize} font-bold tracking-[-0.025em]`}
        >
          <span className={isDark ? 'text-white' : 'text-[#081121]'}>Full</span>{' '}
          <span className={isDark ? 'text-[#7DD3FC]' : 'text-[#0B4EA2]'}>Remove</span>
        </span>
        {showSubtitle && (
          <span
            className={`mt-1 text-[11px] font-medium leading-none ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {label}
          </span>
        )}
      </span>
    </span>
  );
}
