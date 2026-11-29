import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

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
  const [imgFailed, setImgFailed] = useState(false);

  const heightClass =
    size === 'sm' ? 'h-9 w-auto' : size === 'lg' ? 'h-12 w-auto' : 'h-11 w-auto';

  const emblemBoxClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl'
        : 'h-9 w-9 rounded-lg';

  const altText = label && label !== 'Full Remove' ? `Full Remove — ${label}` : 'Full Remove';

  if (tone === 'dark') {
    return (
      <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
        <span
          className={`${emblemBoxClass} flex shrink-0 items-center justify-center border border-white/15 bg-white/[0.08] text-[#22D3EE] shadow-inner`}
        >
          <ShieldCheck className={size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'} />
        </span>
        <span className="flex flex-col leading-none">
          <span
            className={`font-display font-extrabold tracking-tight ${
              size === 'lg' ? 'text-lg' : size === 'sm' ? 'text-sm' : 'text-base'
            }`}
          >
            <span className="text-white">Full</span>{' '}
            <span className="text-[#22D3EE]">Remove</span>
          </span>
          {label && label !== 'Full Remove' && (
            <span className="mt-0.5 text-[10px] font-medium tracking-wide text-slate-400">
              {label}
            </span>
          )}
        </span>
      </span>
    );
  }

  if (imgFailed) {
    return (
      <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
        <span
          className={`${emblemBoxClass} flex shrink-0 items-center justify-center bg-[#07142B] text-[#22D3EE]`}
        >
          <ShieldCheck className="h-4 w-4" />
        </span>
        <span className="font-display text-base font-extrabold tracking-tight">
          <span className="text-[#07142B]">Full</span>{' '}
          <span className="text-[#0B7285]">Remove</span>
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap">
      <img
        src={OFFICIAL_LOGO_SRC}
        alt={altText}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${heightClass} max-w-full shrink-0 object-contain mix-blend-multiply`}
      />
    </span>
  );
}
