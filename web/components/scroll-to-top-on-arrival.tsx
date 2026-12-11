'use client';

import { useEffect } from 'react';

/**
 * Opens a page at the top on every arrival.
 *
 * Next's own reset on navigation (`InnerScrollAndFocusHandler` in
 * `next/dist/client/components/layout-router.js`) scrolls to the new
 * segment's first DOM node. Under a `loading.tsx` that node can be the
 * `<script async>` Next renders for the loading chunk, which React hoists
 * into `<body>`; Next then walks body's siblings from there: in development
 * it lands on the dev overlay's script at the foot of the page and scrolls
 * there, in production it finds nothing and keeps the previous page's
 * scroll. Either way the page opened mid-way. A passive effect runs after
 * Next's handler (a class `componentDidMount`, layout phase), so this has
 * the last word. `instant` beats any smooth-scroll CSS.
 */
export function ScrollToTopOnArrival() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  return null;
}
