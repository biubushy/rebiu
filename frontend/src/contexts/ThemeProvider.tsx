// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/**
 * 全局主题：dark / light 切换，切换时 GSAP 模糊遮罩过渡（FadeContent 同款 blur 语义）。
 */

import { gsap } from "gsap";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  applyThemeToDocument,
  readStoredTheme,
  THEME_STORAGE_KEY,
  type ThemeMode,
} from "@/lib/theme";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  transitioning: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function runThemeTransition(onMidpoint: () => void): Promise<void> {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.setAttribute("aria-hidden", "true");
    overlay.className = "rebiu-theme-transition-overlay";
    document.body.appendChild(overlay);

    const tl = gsap.timeline({
      onComplete: () => {
        overlay.remove();
        resolve();
      },
    });

    tl.set(overlay, { opacity: 0, backdropFilter: "blur(0px)", webkitBackdropFilter: "blur(0px)" })
      .to(overlay, {
        opacity: 1,
        backdropFilter: "blur(14px)",
        webkitBackdropFilter: "blur(14px)",
        duration: 0.22,
        ease: "power2.in",
        onComplete: onMidpoint,
      })
      .to(overlay, {
        opacity: 0,
        backdropFilter: "blur(0px)",
        webkitBackdropFilter: "blur(0px)",
        duration: 0.32,
        ease: "power2.out",
      });
  });
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme());
  const [transitioning, setTransitioning] = useState(false);
  const lockRef = useRef(false);

  useEffect(() => {
    applyThemeToDocument(readStoredTheme());
  }, []);

  const commitTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    applyThemeToDocument(mode);
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    document.documentElement.classList.add("theme-transition-colors");
    window.setTimeout(() => {
      document.documentElement.classList.remove("theme-transition-colors");
    }, 400);
  }, []);

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      if (mode === theme || lockRef.current) return;
      lockRef.current = true;
      setTransitioning(true);
      void runThemeTransition(() => commitTheme(mode)).finally(() => {
        lockRef.current = false;
        setTransitioning(false);
      });
    },
    [commitTheme, theme],
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, transitioning }),
    [theme, setTheme, toggleTheme, transitioning],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
