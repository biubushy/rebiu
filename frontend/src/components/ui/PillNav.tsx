// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { CONTRAST_SURFACE_ATTR } from '@/lib/contrastInk';
import { cn } from '@/lib/utils';

/** 与 AdminShell `LAYOUT.headerOffset` 对齐 */
const MOBILE_MENU_TOP = '4.75rem';

export type PillNavItem = {
  label: string;
  href: string;
  ariaLabel?: string;
};

export type LogoMenuItem = {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  variant?: 'default' | 'danger';
};

export interface PillNavProps {
  logo: string | React.ReactNode;
  logoAlt?: string;
  items: PillNavItem[];
  activeHref?: string;
  className?: string;
  ease?: string;
  baseColor?: string;
  pillColor?: string;
  hoveredPillTextColor?: string;
  pillTextColor?: string;
  onMobileMenuClick?: () => void;
  initialLoadAnimation?: boolean;
  /** 点击圆形 logo 弹出的菜单项（如退出登录） */
  logoMenuItems?: LogoMenuItem[];
  /** 嵌入 AdminShell 顶栏时使用 relative 定位 */
  embedded?: boolean;
}

const PillNav: React.FC<PillNavProps> = ({
  logo,
  logoAlt = 'Logo',
  items,
  activeHref,
  className = '',
  ease = 'power3.easeOut',
  baseColor = '#fff',
  pillColor = '#120F17',
  hoveredPillTextColor = '#120F17',
  pillTextColor,
  onMobileMenuClick,
  initialLoadAnimation = true,
  logoMenuItems,
  embedded = false,
}: PillNavProps) => {
  const { t } = useTranslation();
  const resolvedPillTextColor = pillTextColor ?? baseColor;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLogoMenuOpen, setIsLogoMenuOpen] = useState(false);
  const circleRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const tlRefs = useRef<Array<gsap.core.Timeline | null>>([]);
  const activeTweenRefs = useRef<Array<gsap.core.Tween | null>>([]);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const logoSpinRef = useRef<HTMLDivElement | null>(null);
  const logoTweenRef = useRef<gsap.core.Tween | null>(null);
  const hamburgerRef = useRef<HTMLButtonElement | null>(null);
  const navItemsRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLAnchorElement | HTMLButtonElement | null>(null);
  const logoMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isLogoMenuOpen) return;
    const onDocClick = (event: MouseEvent) => {
      if (logoMenuRef.current?.contains(event.target as Node)) return;
      setIsLogoMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [isLogoMenuOpen]);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMobileMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileMenuOpen, closeMobileMenu]);

  useEffect(() => {
    const layout = () => {
      circleRefs.current.forEach(circle => {
        if (!circle?.parentElement) return;

        const pill = circle.parentElement as HTMLElement;
        const rect = pill.getBoundingClientRect();
        const { width: w, height: h } = rect;
        const R = ((w * w) / 4 + h * h) / (2 * h);
        const D = Math.ceil(2 * R) + 2;
        const delta = Math.ceil(R - Math.sqrt(Math.max(0, R * R - (w * w) / 4))) + 1;
        const originY = D - delta;

        circle.style.width = `${D}px`;
        circle.style.height = `${D}px`;
        circle.style.bottom = `-${delta}px`;

        gsap.set(circle, {
          xPercent: -50,
          scale: 0,
          transformOrigin: `50% ${originY}px`
        });

        const label = pill.querySelector<HTMLElement>('.pill-label');
        const white = pill.querySelector<HTMLElement>('.pill-label-hover');

        if (label) gsap.set(label, { y: 0 });
        if (white) gsap.set(white, { y: h + 12, opacity: 0 });

        const index = circleRefs.current.indexOf(circle);
        if (index === -1) return;

        tlRefs.current[index]?.kill();
        const tl = gsap.timeline({ paused: true });

        tl.to(circle, { scale: 1.2, xPercent: -50, duration: 2, ease, overwrite: 'auto' }, 0);

        if (label) {
          tl.to(label, { y: -(h + 8), duration: 2, ease, overwrite: 'auto' }, 0);
        }

        if (white) {
          gsap.set(white, { y: Math.ceil(h + 100), opacity: 0 });
          tl.to(white, { y: 0, opacity: 1, duration: 2, ease, overwrite: 'auto' }, 0);
        }

        tlRefs.current[index] = tl;
      });
    };

    layout();

    const onResize = () => layout();
    window.addEventListener('resize', onResize);

    if (document.fonts) {
      document.fonts.ready.then(layout).catch(() => {});
    }

    if (initialLoadAnimation) {
      const logo = logoRef.current;
      const navItems = navItemsRef.current;

      if (logo) {
        gsap.set(logo, { scale: 0 });
        gsap.to(logo, {
          scale: 1,
          duration: 0.6,
          ease
        });
      }

      if (navItems) {
        gsap.set(navItems, { width: 0, overflow: 'hidden' });
        gsap.to(navItems, {
          width: 'auto',
          duration: 0.6,
          ease
        });
      }
    }

    return () => window.removeEventListener('resize', onResize);
  }, [items, ease, initialLoadAnimation]);

  const handleEnter = (i: number) => {
    const tl = tlRefs.current[i];
    if (!tl) return;
    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(tl.duration(), {
      duration: 0.3,
      ease,
      overwrite: 'auto'
    });
  };

  const handleLeave = (i: number) => {
    const tl = tlRefs.current[i];
    if (!tl) return;
    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(0, {
      duration: 0.2,
      ease,
      overwrite: 'auto'
    });
  };

  const handleLogoEnter = () => {
    const spin = logoSpinRef.current;
    if (!spin) return;
    logoTweenRef.current?.kill();
    gsap.set(spin, { rotate: 0 });
    logoTweenRef.current = gsap.to(spin, {
      rotate: 360,
      duration: 0.2,
      ease,
      overwrite: 'auto',
    });
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((open) => {
      const next = !open;
      if (next) {
        setIsLogoMenuOpen(false);
      }
      onMobileMenuClick?.();
      return next;
    });
  };

  /** 与 React Bits PillNav 一致：两线 GSAP 旋转 + 微移叠成 × */
  useEffect(() => {
    const hamburger = hamburgerRef.current;
    if (!hamburger) return;
    const lines = hamburger.querySelectorAll<HTMLElement>('.hamburger-line');
    if (lines.length < 2) return;

    if (isMobileMenuOpen) {
      gsap.to(lines[0], { rotation: 45, y: 3, duration: 0.3, ease });
      gsap.to(lines[1], { rotation: -45, y: -3, duration: 0.3, ease });
    } else {
      gsap.to(lines[0], { rotation: 0, y: 0, duration: 0.3, ease });
      gsap.to(lines[1], { rotation: 0, y: 0, duration: 0.3, ease });
    }
  }, [isMobileMenuOpen, ease]);

  const mobileNavLinkClass = (isActive: boolean) =>
    cn(
      'flex w-full items-center rounded-xl px-4 py-3.5 text-base font-medium transition-colors duration-200',
      isActive
        ? 'bg-[var(--text-primary)] text-[var(--bg-base)]'
        : 'text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] active:bg-[var(--glass-bg-hover)]',
    );

  const isExternalLink = (href: string) =>
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('//') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('#');

  const isRouterLink = (href?: string) => href && !isExternalLink(href);

  const logoButtonStyle: React.CSSProperties = {
    width: 'var(--nav-h)',
    height: 'var(--nav-h)',
    background: 'var(--base, #fff)',
    color: 'var(--hover-text, #0a0a0a)',
  };

  const logoImage = (
    <div ref={logoSpinRef} className="flex h-full w-full items-center justify-center p-1.5">
      {typeof logo === "string" ? (
        <img
          src={logo}
          alt=""
          ref={logoImgRef}
          className="block h-full w-full object-contain"
        />
      ) : (
        logo
      )}
    </div>
  );

  const renderLogo = () => {
    if (logoMenuItems?.length) {
      return (
        <div className="relative" ref={logoMenuRef}>
          <button
            type="button"
            aria-label={logoAlt}
            aria-haspopup="menu"
            aria-expanded={isLogoMenuOpen}
            onMouseEnter={handleLogoEnter}
            onClick={() => setIsLogoMenuOpen((open) => !open)}
            ref={(el) => {
              logoRef.current = el;
            }}
            className="rounded-full p-2 inline-flex items-center justify-center overflow-hidden cursor-pointer border-0"
            style={logoButtonStyle}
            {...{ [CONTRAST_SURFACE_ATTR]: '' }}
          >
            {logoImage}
          </button>
          {isLogoMenuOpen ? (
            <ul
              role="menu"
              className="absolute left-0 top-[calc(var(--nav-h)+8px)] z-[1001] hidden min-w-[10rem] list-none rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-elevated)] p-1.5 shadow-xl md:block"
            >
              {logoMenuItems.map((item) => (
                <li key={item.label} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--glass-bg-hover)]"
                    style={{
                      color: item.variant === 'danger' ? 'var(--status-error)' : 'var(--text-primary)',
                    }}
                    onClick={() => {
                      setIsLogoMenuOpen(false);
                      item.onClick();
                    }}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      );
    }

    if (isRouterLink(items?.[0]?.href)) {
      return (
        <Link
          to={items[0].href}
          aria-label="Home"
          onMouseEnter={handleLogoEnter}
          role="menuitem"
          ref={(el) => {
            logoRef.current = el;
          }}
          className="rounded-full p-2 inline-flex items-center justify-center overflow-hidden"
          style={logoButtonStyle}
          {...{ [CONTRAST_SURFACE_ATTR]: '' }}
        >
          {logoImage}
        </Link>
      );
    }

    return (
      <a
        href={items?.[0]?.href || '#'}
        aria-label="Home"
        onMouseEnter={handleLogoEnter}
        ref={(el) => {
          logoRef.current = el;
        }}
        className="rounded-full p-2 inline-flex items-center justify-center overflow-hidden"
        style={logoButtonStyle}
        {...{ [CONTRAST_SURFACE_ATTR]: '' }}
      >
        {logoImage}
      </a>
    );
  };

  const cssVars = {
    ['--base']: baseColor,
    ['--pill-bg']: pillColor,
    ['--hover-text']: hoveredPillTextColor,
    ['--pill-text']: resolvedPillTextColor,
    ['--nav-h']: '42px',
    ['--logo']: '36px',
    ['--pill-pad-x']: '18px',
    ['--pill-gap']: '3px'
  } as React.CSSProperties;

  return (
    <>
    <div
      className={
        embedded
          ? `relative z-[1000] w-full md:w-auto ${className}`
          : `absolute top-[1em] z-[1000] w-full left-0 md:w-auto md:left-auto ${className}`
      }
    >
      <nav
        className="flex w-full items-center justify-between box-border px-0 md:w-max md:justify-start"
        aria-label="Primary"
        style={cssVars}
      >
        {renderLogo()}

        <div
          ref={navItemsRef}
          className="relative items-center rounded-full hidden md:flex ml-2"
          style={{
            height: 'var(--nav-h)',
            background: 'var(--base, #000)'
          }}
        >
          <ul
            role="menubar"
            className="list-none flex items-stretch m-0 p-[3px] h-full"
            style={{ gap: 'var(--pill-gap)' }}
          >
            {items.map((item, i) => {
              const isActive = activeHref === item.href;

              const pillStyle: React.CSSProperties = {
                background: 'var(--pill-bg, #fff)',
                color: 'var(--pill-text, var(--base, #000))',
                paddingLeft: 'var(--pill-pad-x)',
                paddingRight: 'var(--pill-pad-x)'
              };

              const PillContent = (
                <>
                  <span
                    className="hover-circle absolute left-1/2 bottom-0 rounded-full z-[1] block pointer-events-none"
                    style={{
                      background: 'var(--base, #000)',
                      willChange: 'transform'
                    }}
                    aria-hidden="true"
                    ref={el => {
                      circleRefs.current[i] = el;
                    }}
                  />
                  <span className="label-stack relative inline-block leading-[1] z-[2]">
                    <span
                      className="pill-label relative z-[2] inline-block leading-[1]"
                      style={{ willChange: 'transform' }}
                    >
                      {item.label}
                    </span>
                    <span
                      className="pill-label-hover absolute left-0 top-0 z-[3] inline-block"
                      style={{
                        color: 'var(--hover-text, #fff)',
                        willChange: 'transform, opacity'
                      }}
                      aria-hidden="true"
                    >
                      {item.label}
                    </span>
                  </span>
                  {isActive && (
                    <span
                      className="absolute left-1/2 -bottom-[6px] -translate-x-1/2 w-3 h-3 rounded-full z-[4]"
                      style={{ background: 'var(--base, #000)' }}
                      aria-hidden="true"
                    />
                  )}
                </>
              );

              const basePillClasses =
                'relative overflow-hidden inline-flex items-center justify-center h-full no-underline rounded-full box-border font-semibold text-[16px] leading-[0] uppercase tracking-[0.2px] whitespace-nowrap cursor-pointer px-0';

              return (
                <li key={item.href} role="none" className="flex h-full">
                  {isRouterLink(item.href) ? (
                    <Link
                      role="menuitem"
                      to={item.href}
                      className={basePillClasses}
                      style={pillStyle}
                      aria-label={item.ariaLabel || item.label}
                      onMouseEnter={() => handleEnter(i)}
                      onMouseLeave={() => handleLeave(i)}
                    >
                      {PillContent}
                    </Link>
                  ) : (
                    <a
                      role="menuitem"
                      href={item.href}
                      className={basePillClasses}
                      style={pillStyle}
                      aria-label={item.ariaLabel || item.label}
                      onMouseEnter={() => handleEnter(i)}
                      onMouseLeave={() => handleLeave(i)}
                    >
                      {PillContent}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <button
          ref={hamburgerRef}
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
          aria-expanded={isMobileMenuOpen}
          aria-controls="pill-nav-mobile-menu"
          className="md:hidden flex flex-col items-center justify-center gap-1 rounded-full border-0 cursor-pointer p-0 relative transition-transform active:scale-95"
          style={{
            width: 'var(--nav-h)',
            height: 'var(--nav-h)',
            background: 'var(--base, #000)'
          }}
        >
          <span
            className="hamburger-line block h-0.5 w-4 rounded origin-center"
            style={{ background: 'var(--pill-bg, #fff)' }}
          />
          <span
            className="hamburger-line block h-0.5 w-4 rounded origin-center"
            style={{ background: 'var(--pill-bg, #fff)' }}
          />
        </button>
      </nav>
    </div>

    {isMobileMenuOpen ? (
      <div className="md:hidden fixed inset-0 z-[60]" role="presentation">
        <button
          type="button"
          className="absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 animate-in fade-in"
          aria-label={t('nav.closeMenu')}
          onClick={closeMobileMenu}
        />
        <div
          id="pill-nav-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={t('nav.mainNav')}
          className="absolute inset-x-0 border-b border-[var(--glass-border)] bg-[var(--bg-elevated)]/98 shadow-lg backdrop-blur-md animate-in slide-in-from-top-2 fade-in duration-300 ease-out"
          style={{ top: MOBILE_MENU_TOP }}
        >
          <nav className="mx-auto w-full max-w-6xl px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {items.map((item) => {
                const isActive = activeHref === item.href;
                const linkProps = {
                  className: mobileNavLinkClass(isActive),
                  onClick: closeMobileMenu,
                };
                return (
                  <li key={item.href}>
                    {isRouterLink(item.href) ? (
                      <Link to={item.href} {...linkProps} aria-current={isActive ? 'page' : undefined}>
                        {item.label}
                      </Link>
                    ) : (
                      <a href={item.href} {...linkProps}>
                        {item.label}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
            {logoMenuItems?.length ? (
              <div className="mt-2 border-t border-[var(--glass-border)] pt-2">
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {logoMenuItems.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        className={cn(
                          'flex w-full items-center gap-2 rounded-xl px-4 py-3.5 text-left text-base font-medium transition-colors',
                          item.variant === 'danger'
                            ? 'text-[var(--status-error)] hover:bg-[var(--status-error)]/10'
                            : 'text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]',
                        )}
                        onClick={() => {
                          closeMobileMenu();
                          item.onClick();
                        }}
                      >
                        {item.icon}
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </nav>
        </div>
      </div>
    ) : null}
    </>
  );
};

export default PillNav;
