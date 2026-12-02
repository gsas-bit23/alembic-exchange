'use client';
// Flags low-power devices once after mount (redesign spec R6) by setting
// `data-lowpower` on <html>; globals.css then hides extra particles and drops
// backdrop blur. Runs in an effect, so server and first client render match.
import { useEffect } from 'react';

interface NavigatorHints {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

export function isLowPower(nav: NavigatorHints): boolean {
  return (
    (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 4) ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) ||
    nav.connection?.saveData === true
  );
}

export function PerfHints() {
  useEffect(() => {
    if (isLowPower(navigator as NavigatorHints)) {
      document.documentElement.setAttribute('data-lowpower', '');
    }
  }, []);
  return null;
}

export default PerfHints;
