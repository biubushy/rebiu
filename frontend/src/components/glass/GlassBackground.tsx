// Developed by biubushy in 2026-07. https://github.com/biubushy/rebiu
/**
 * 静态背景层：主题感知 CSS 渐变 + 噪点（性能优先，无 WebGL）。
 */

const NOISE_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

export default function GlassBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--bg-base)] transition-colors duration-300"
      aria-hidden
      data-contrast-surface
    >
      <div
        className="absolute inset-0 transition-[background-image] duration-500"
        style={{
          backgroundImage: [
            "radial-gradient(ellipse 90% 60% at 50% -10%, var(--bg-spot-strong), transparent 55%)",
            "radial-gradient(ellipse 50% 40% at 100% 80%, var(--bg-spot-soft), transparent 50%)",
          ].join(", "),
        }}
      />
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: "var(--noise-opacity)",
          backgroundImage: NOISE_DATA_URI,
          backgroundSize: "128px 128px",
        }}
      />
    </div>
  );
}
