import { useEffect, useRef, useState } from 'react';

// Returns [ref, width]: attach `ref` to an element and `width` follows its
// pixel width as the window is resized. Used so the chart always fits its card.
export default function useElementWidth(initialWidth = 600) {
  const ref = useRef(null);
  const [width, setWidth] = useState(initialWidth);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    const update = () => setWidth(Math.round(element.getBoundingClientRect().width) || initialWidth);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [initialWidth]);

  return [ref, width];
}