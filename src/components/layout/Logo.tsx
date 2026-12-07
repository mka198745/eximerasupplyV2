import { cn } from '../../utils/cn';

interface LogoProps {
  theme?: 'dark' | 'light';
  className?: string;
  showText?: boolean;
  size?: number;
  logoUrl?: string;
}

export function Logo({ className, showText = true, size = 42, logoUrl }: LogoProps) {
  const sizeRem = `${size / 16}rem`;
  // Varsayılan logo: v2 sürümlü dosyalar (eski adlar da varsayılan sayılır —
  // kayıtlı config'lerde eski URL kalmış olsa bile doğru çözümlenir).
  const isDefaultLogo =
    !logoUrl ||
    logoUrl === '/2.png' ||
    logoUrl === '/eximera-logo-horizontal.png' ||
    logoUrl === '/eximera-logo-v2.png' ||
    logoUrl === '/eximera-logo-full.png' ||
    logoUrl === '/eximera-emblem.png' ||
    logoUrl === '/eximera-emblem-v2.png';

  const resolvedSrc = isDefaultLogo
    ? showText
      ? '/eximera-logo-v2.png'
      : '/eximera-emblem-v2.png'
    : logoUrl;

  return (
    <div className={cn('flex items-center select-none', className)}>
      <img
        src={resolvedSrc}
        alt="EXIMERA TRADE"
        style={{
          height: sizeRem,
          width: 'auto',
          maxWidth: 'none',
          objectFit: 'contain',
        }}
        className="flex-shrink-0 block transition-transform duration-300 group-hover:scale-[1.03]"
        decoding="async"
      />
    </div>
  );
}
