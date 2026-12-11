import { useEffect, useRef, useState } from 'react';
import { roundRupees } from '../utils/formatCurrency';
import { soundEngine } from '../utils/soundEngine';

interface AnimatedRupeesProps {
  value: number;
  prefix?: string;
  startFromZero?: boolean;
  durationMs?: number;
  enableSoundTicks?: boolean;
  className?: string;
}

function formatWithFixedPrecision(amount: number, decimals: number): string {
  const safe = Math.max(0, amount);
  return `₹${safe.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function AnimatedRupees({
  value,
  prefix = '',
  startFromZero = false,
  durationMs = 1100,
  enableSoundTicks = false,
  className = '',
}: AnimatedRupeesProps) {
  const target = roundRupees(value);
  const prevValueRef = useRef<number>(startFromZero ? 0 : target);
  const [displayValue, setDisplayValue] = useState<number>(startFromZero ? 0 : target);
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    const startVal = startFromZero ? 0 : prevValueRef.current;
    const endVal = target;

    if (Math.abs(endVal - startVal) < 0.0001) {
      setDisplayValue(endVal);
      prevValueRef.current = endVal;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Smooth easeOutQuart curve for crisp one-by-one digit stepping near the target
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplayValue(current);

      if (enableSoundTicks && progress < 0.98 && now - lastTickRef.current >= 85) {
        lastTickRef.current = now;
        soundEngine.playDigitTick(progress);
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(endVal);
        prevValueRef.current = endVal;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevValueRef.current = endVal;
    };
  }, [target, startFromZero, durationMs, enableSoundTicks]);

  const decimals = Number.isInteger(target) ? 0 : Math.abs(target) < 0.01 ? 3 : 2;
  const formatted = `${prefix}${formatWithFixedPrecision(displayValue, decimals)}`;

  return (
    <span className={`inline-flex items-baseline font-mono-tabular ${className}`}>
      {formatted.split('').map((ch, idx) => {
        const isDigit = ch >= '0' && ch <= '9';
        return (
          <span
            key={`${idx}-${isDigit ? ch : 'sep'}`}
            className={isDigit ? 'digit-char-pop inline-block' : 'inline-block'}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
}
