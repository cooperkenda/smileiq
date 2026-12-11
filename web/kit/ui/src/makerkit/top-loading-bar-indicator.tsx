'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

import type { LoadingBarRef } from 'react-top-loading-bar';
import LoadingBar from 'react-top-loading-bar';

/**
 * The top progress bar is drawn ONCE, by `TopLoadingBarHost` at the root
 * (`RootProviders`); every `GlobalLoader` (each route's `loading.tsx`) only
 * says it is loading through `TopLoadingBarIndicator`, which draws nothing.
 *
 * Why (2026-11-24): the bar is `position: fixed` at the top. Drawn inside a
 * route's `loading.tsx` it was the first box of the new segment, and Next's
 * arrival scroll (`InnerScrollHandler`, layout-router.js) measures that
 * segment's top against `scroll-padding-top` (56px, under the app bar): a
 * box at 0 reads as hidden, so Next scrolled the page down 32px to put the
 * skeleton right under the app bar, and every page opened with its top
 * padding cut off.
 *
 * Each indicator counts itself in while mounted, so two loaders mounting at
 * once (the sign-in redirect) never leave the bar stuck part way.
 */
let activeLoaders = 0;
const listeners = new Set<() => void>();

function setActiveLoaders(next: number) {
  activeLoaders = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Says "loading" while mounted; draws nothing. */
export function TopLoadingBarIndicator() {
  useEffect(() => {
    setActiveLoaders(activeLoaders + 1);

    return () => {
      setActiveLoaders(Math.max(0, activeLoaders - 1));
    };
  }, []);

  return null;
}

/** The one bar, mounted once at the root. */
export function TopLoadingBarHost() {
  const ref = useRef<LoadingBarRef>(null);
  const started = useRef(false);
  const loading = useSyncExternalStore(
    subscribe,
    () => activeLoaders > 0,
    () => false,
  );

  useEffect(() => {
    const bar = ref.current;

    if (!bar) return;

    if (loading) {
      // Still running from a loader that just handed over: keep it going.
      if (started.current) return;

      started.current = true;
      bar.continuousStart(0, 300);

      return;
    }

    // Only finish a bar that ran (completing an idle one flashes it full),
    // and a beat later: a loader mounting next keeps the same bar running
    // instead of starting over inside the finish's fade timers.
    if (!started.current) return;

    const finish = window.setTimeout(() => {
      started.current = false;
      bar.complete();
    }, 150);

    return () => window.clearTimeout(finish);
  }, [loading]);

  return (
    <LoadingBar
      className={'bg-primary'}
      height={4}
      waitingTime={0}
      shadow
      color={''}
      ref={ref}
    />
  );
}
