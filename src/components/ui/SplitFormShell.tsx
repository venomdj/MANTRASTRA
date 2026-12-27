import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CHAYAN_EASE } from './Motion';

interface SplitFormShellProps {
  /** 'auth' fills the public viewport cleanly; 'portal' fills AppShell full width */
  variant?: 'auth' | 'portal';
  eyebrow?: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomeDescription: string;
  /** Optional status/progress/highlights rendered on the left orb stage */
  welcomeAside?: ReactNode;
  formTitle?: string;
  formSubtitle?: string;
  /** Optional footer line below the form */
  formFooter?: ReactNode;
  /** Show subtle decorative sphere in bottom-right corner of the form stage */
  cornerOrb?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * Full-bleed split-panel form container modeled on the sculpted-orb reference,
 * strictly themed to Arctic Ice (day) and Black Sesame · Almond Foam · Melon Soda (night).
 */
export function SplitFormShell({
  variant = 'auth',
  eyebrow,
  welcomeTitle,
  welcomeSubtitle,
  welcomeDescription,
  welcomeAside,
  formTitle,
  formSubtitle,
  formFooter,
  cornerOrb,
  children,
  className = '',
}: SplitFormShellProps) {
  const reduce = useReducedMotion();
  const isAuth = variant === 'auth';
  const showCornerOrb = cornerOrb ?? isAuth;

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.45, ease: CHAYAN_EASE }}
      className={`split-form-shell w-full grid grid-cols-1 lg:grid-cols-12 ${
        isAuth ? 'min-h-[calc(100vh-118px)]' : 'min-h-[520px]'
      } ${className}`}
    >
      {/* Left sculpted-orb welcome stage */}
      <div
        className={`split-form-hero relative flex flex-col justify-between ${
          isAuth
            ? 'lg:col-span-5 xl:col-span-6 p-8 sm:p-10 lg:p-14 xl:p-16 min-h-[260px] lg:min-h-full'
            : 'lg:col-span-4 p-7 sm:p-9 lg:p-10 min-h-[220px] lg:min-h-full'
        }`}
      >
        <div aria-hidden="true" className="split-orb split-orb-main" />
        <div aria-hidden="true" className="split-orb split-orb-lower-left" />
        <div aria-hidden="true" className="split-orb split-orb-float" />

        <div className="relative z-10 flex flex-col h-full justify-between gap-8 w-full">
          <div className="my-auto flex flex-col gap-5 sm:gap-6 w-full">
            <div className="space-y-4 w-full">
              <h2
                className={`font-extrabold tracking-[-0.03em] leading-[0.98] text-white dark:text-[#F2ECE1] ${
                  isAuth ? 'text-5xl sm:text-6xl xl:text-[72px]' : 'text-3xl sm:text-4xl xl:text-[42px]'
                }`}
              >
                {welcomeTitle}
              </h2>
              <p
                className={`font-bold tracking-[0.08em] uppercase text-white/95 dark:text-[#DDD3C3] ${
                  isAuth ? 'text-base sm:text-lg xl:text-[21px]' : 'text-xs sm:text-sm'
                }`}
              >
                {welcomeSubtitle}
              </p>
              <div className="h-[2px] w-20 rounded-full bg-white/45 dark:bg-[#6AD6A3]/60" />
              <p
                className={`font-ios text-white/92 dark:text-[#F2ECE1]/92 leading-[1.48] w-full ${
                  isAuth
                    ? 'text-[19px] sm:text-[21px] xl:text-[23px] font-normal pt-1'
                    : 'text-[15px] sm:text-[16px] font-normal pt-0.5'
                }`}
              >
                {welcomeDescription}
              </p>
            </div>
          </div>

          {welcomeAside ? (
            <div className="pt-6 border-t border-white/22 w-full">{welcomeAside}</div>
          ) : null}
        </div>
      </div>

      {/* Right wide airy form stage */}
      <div
        className={`relative flex flex-col justify-center overflow-hidden ${
          isAuth
            ? 'lg:col-span-7 xl:col-span-6 px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14 xl:px-20'
            : 'lg:col-span-8 px-6 py-7 sm:px-9 sm:py-9 lg:px-12 lg:py-10'
        }`}
      >
        {showCornerOrb ? <div aria-hidden="true" className="split-corner-orb" /> : null}

        <div className="relative z-10 w-full space-y-6">
          {(formTitle || formSubtitle) ? (
            <div className="space-y-2">
              {formTitle ? (
                <h1
                  className={`font-bold tracking-tight text-[var(--ink)] ${
                    isAuth ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-[26px]'
                  }`}
                >
                  {formTitle}
                </h1>
              ) : null}
              {formSubtitle ? (
                <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed max-w-2xl">
                  {formSubtitle}
                </p>
              ) : null}
            </div>
          ) : null}

          {children}

          {formFooter ? (
            <div className="pt-2 text-sm text-[var(--ink-muted)]">{formFooter}</div>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}
