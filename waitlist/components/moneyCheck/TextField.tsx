import { forwardRef, type InputHTMLAttributes } from 'react';
import Problem from '../Problem';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id' | 'className'> & {
  id: string;
  label: string;
  onValue: (value: string) => void;
  invalid: boolean;
  /** Id of the text that explains this field while it is invalid. */
  errorId: string;
  /** What is wrong, said right under the field. Leave it out when that text sits elsewhere. */
  error?: string | null;
  /** Id of the helper text that always describes this field. */
  helpId?: string;
};

const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { id, label, onValue, invalid, errorId, error, helpId, ...input },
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
        className="field"
        onChange={(event) => onValue(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy || undefined}
      />
      {error !== undefined && (
        <div className="mc-note">
          <Problem id={errorId} message={error} />
        </div>
      )}
    </div>
  );
});

export default TextField;
