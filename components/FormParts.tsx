'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type Errors = Record<string, string>;

/** The messages of a form, each beside its own field. Used by the sign-up form and the join steps. */
export function useFieldErrors() {
  const [errors, setErrors] = useState<Errors>({});
  const form = useRef<HTMLFormElement | null>(null);
  const checked = useRef(false);

  // After a check, the cursor goes to the first field that needs another look.
  useEffect(() => {
    if (!checked.current) return;
    checked.current = false;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] button')?.focus();
  }, [errors]);

  return {
    errors,
    form,
    /** Shows the messages of a check. True if something needs another look. */
    report(next: Errors) {
      checked.current = true;
      setErrors(next);
      return Object.keys(next).length > 0;
    },
    /** A field that is being corrected loses its message. */
    clear(name: string) {
      if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest);
    },
    /** Marks a wrong field and ties it to its message, and to its hint if it has one. */
    field(name: string, hint?: string) {
      const described = [errors[name] && `${name}-error`, hint].filter(Boolean).join(' ');
      return { 'aria-invalid': errors[name] ? true : undefined, 'aria-describedby': described || undefined };
    },
  };
}

export function FieldError({ name, text }: { name: string; text?: string }) {
  return text ? <p className="err" id={`${name}-error`}>{text}</p> : null;
}

/** Takes the place of a form once it is sent, and moves the reader to its headline. "h1" is for a page that has no other left. */
export function Sent({ title, as: Head = 'h3', children }: { title: string; as?: 'h1' | 'h3'; children: ReactNode }) {
  const head = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => head.current?.focus(), []);
  return (
    <div className="done">
      <svg className="tick" viewBox="0 0 48 48" aria-hidden="true">
        <path pathLength={1} d="M7 25.5 18.5 37 41 12" />
      </svg>
      <Head ref={head} tabIndex={-1}>{title}</Head>
      {children}
    </div>
  );
}
