
import { cn } from '../../utils/cn';
import { Badge } from './Badge';
import { AnimatedSection } from './AnimatedSection';

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  titleHighlight?: string;
  description?: string;
  align?: 'left' | 'center';
  dark?: boolean;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  titleHighlight,
  description,
  align = 'center',
  dark = false,
  className,
}: SectionHeaderProps) {
  const textColor = dark ? 'text-white' : 'text-slate-900';
  const descColor = dark ? 'text-slate-400' : 'text-slate-600';
  const alignClass = align === 'center' ? 'text-center mx-auto' : '';

  return (
    <div className={cn(alignClass, 'max-w-3xl mb-16 lg:mb-20', className)}>
      {eyebrow && (
        <AnimatedSection delay={0}>
          <Badge variant={dark ? 'blue' : 'dark'} className="mb-4">
            {eyebrow}
          </Badge>
        </AnimatedSection>
      )}
      <AnimatedSection delay={100}>
        <h2
          className={cn(
            'text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]',
            textColor
          )}
        >
          {title}
          {titleHighlight && (
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">
              {' '}{titleHighlight}
            </span>
          )}
        </h2>
      </AnimatedSection>
      {description && (
        <AnimatedSection delay={200}>
          <p className={cn('mt-5 text-lg md:text-xl leading-relaxed', descColor)}>
            {description}
          </p>
        </AnimatedSection>
      )}
    </div>
  );
}
