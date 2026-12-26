'use client';

import { useEffect, useState } from 'react';

/** The button that follows along on phones. It is only there while neither the first button nor the form is on the screen. */
export default function StickyJoinBar({ label = 'Join Now' }: { label?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScreen = new Set<Element>();
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((entry) => (entry.isIntersecting ? onScreen.add(entry.target) : onScreen.delete(entry.target)));
      setShow(onScreen.size === 0);
    });
    document.querySelectorAll('.first-screen .btn, #signup').forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);

  return (
    <div className="sticky-join-bar" data-show={show || undefined}>
      <a className="btn" href="#signup">{label}</a>
    </div>
  );
}
