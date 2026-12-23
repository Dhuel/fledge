'use client';

import { useEffect, useId, useRef, useState } from 'react';

// R16: all explanation of setup sits behind the "?". These are its two sentences.
const NOTE = 'Each step switches on a page: step 2 Savings, step 3 Goals. A saved step can be changed.';

// The "?" beside the Set up heading, and the note it opens.
// R17: the note opens on a tap or click, on Enter or Space when the "?" has focus, and while a mouse rests on it.
// R18: "Close" and the Escape key close it, and focus returns to the "?".
// R19: the note floats over the page, so opening or closing it moves nothing else.
export function SetupHelp() {
  // Opened by a press, it stays until it is closed. Opened by a resting mouse, it goes when the mouse leaves.
  const [pressed, setPressed] = useState(false);
  const [rested, setRested] = useState(false);
  const mark = useRef<HTMLButtonElement>(null);
  const noteId = useId();
  const open = pressed || rested;

  const close = () => {
    setPressed(false);
    setRested(false);
    mark.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setPressed(false);
      setRested(false);
      mark.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <span
      className="help"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setRested(true);
      }}
      onPointerLeave={() => setRested(false)}
    >
      <button
        ref={mark}
        type="button"
        className={open ? 'q open' : 'q'}
        aria-label="More about setup"
        aria-expanded={open}
        aria-controls={open ? noteId : undefined}
        onClick={() => {
          if (pressed) close();
          else setPressed(true);
        }}
      >
        <span className="qMark" aria-hidden="true">
          ?
        </span>
      </button>
      {open ? (
        <span className="tip" id={noteId} role="note">
          <span>{NOTE}</span>
          <button type="button" className="btn" onClick={close}>
            Close
          </button>
        </span>
      ) : null}
    </span>
  );
}
