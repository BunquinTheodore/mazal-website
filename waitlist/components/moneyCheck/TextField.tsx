import { forwardRef, type InputHTMLAttributes } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id' | 'className'> & {
  id: string;
  label: string;
  onValue: (value: string) => void;
  invalid: boolean;
  /** Id of the text that explains this field while it is invalid. */
  errorId: string;
  /** Id of the helper text that always describes this field. */
  helpId?: string;
};

const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { id, label, onValue, invalid, errorId, helpId, ...input },
  ref,
) {
  const describedBy = [invalid ? errorId : null, helpId].filter(Boolean).join(' ');
  return (
    <div className="mc-field">
      <label className="mc-label" htmlFor={id}>
        {label}
      </label>
      <input
        {...input}
        ref={ref}
        id={id}
        className="mc-input"
        onChange={(event) => onValue(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy || undefined}
      />
    </div>
  );
});

export default TextField;
