// The pieces the setup forms behind steps 2 and 3 share. Each follows the drawings on 01_Design/screens/3-information-entry.html.
// The R numbers point at 02_Specification/information-entry.md.

export function Warning() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V13 M12 16.5V16.6" />
    </svg>
  );
}

type FieldProps = Readonly<{
  id: string;
  name: string;
  label: string;
  // "money" puts the fixed "$" in front (R11). "date" is the browser's own date picker, with its calendar icon (R12).
  kind?: 'text' | 'money' | 'date';
  typed: string;
  help: string;
  message?: string;
}>;

// One field: its label, which stays visible above it (R7), and under it a line of help or a message.
// R51: a message has words and an icon, the field gets a thicker edge, and the message takes the help line's place.
export function Field({ id, name, label, kind = 'text', typed, help, message }: FieldProps) {
  const refused = message !== undefined;
  const input = (
    <input
      className={refused ? 'in err' : 'in'}
      id={id}
      name={name}
      type={kind === 'date' ? 'date' : 'text'}
      inputMode={kind === 'money' ? 'decimal' : undefined}
      defaultValue={typed}
      autoComplete="off"
      aria-invalid={refused ? true : undefined}
      aria-describedby={refused ? `${id}-message` : `${id}-help`}
    />
  );
  return (
    <div className="f">
      <label className="l" htmlFor={id}>
        {label}
      </label>
      {kind === 'money' ? (
        // R11: the sign is fixed. It is not typed, and it is not sent or stored with the amount.
        <div className="money">
          <span className="pre">$</span>
          {input}
        </div>
      ) : (
        input
      )}
      {refused ? (
        <p className="e" id={`${id}-message`}>
          <Warning />
          {message}
        </p>
      ) : (
        <p className="h" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  );
}
