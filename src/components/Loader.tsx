import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '../lib/hooks/useReducedMotion';

const STORAGE_KEY = 'reelforge_intro_seen';

export function Loader({ onComplete }: { onComplete?: () => void }) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem(STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = useState(0);

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setVisible(false);
    onComplete?.();
  };

  useEffect(() => {
    if (reducedMotion && visible) {
      dismiss();
      return;
    }
    if (!visible) return;

    const start = performance.now();
    const duration = 1450;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed < duration) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(dismiss, 140);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-label="Loading ReelForge"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#09090B] px-6"
        >
          <div className="flex flex-col items-center gap-8">
            {/* Assembling geometric reel frame */}
            <div className="relative flex h-16 w-16 items-center justify-center">
              <motion.div
                initial={{ scale: 0.6, opacity: 0, rotate: -18 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="h-14 w-10 rounded-md border-2 border-[#FAFAFA]"
              />
              <motion.div
                initial={{ x: -16, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="absolute -left-1 top-3 h-2.5 w-2.5 rounded-sm bg-[#6366F1]"
              />
              <motion.div
                initial={{ x: 16, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="absolute -right-1 bottom-3 h-2.5 w-2.5 rounded-sm bg-[#FAFAFA]/40"
              />
            </div>

            <div className="flex flex-col items-center gap-3">
              <span className="font-display text-2xl font-bold tracking-tight text-[#FAFAFA]">
                ReelForge
              </span>
              <div className="flex items-center gap-4">
                <div className="h-[2px] w-40 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-[#6366F1] transition-all duration-75"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="font-mono text-xs tabular-nums text-[#A1A1AA] w-9 text-right">
                  {progress}%
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={dismiss}
              className="text-xs text-[#71717A] hover:text-[#FAFAFA] transition-colors cursor-pointer px-3 py-1.5"
            >
              Skip intro
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
