'use client';

import { useRef, useState, type FormEvent, type RefObject } from 'react';
import { CURRENCIES } from '@/lib/moneyCheck/questions';
import { checkIntro, OTHER_CURRENCY, type IntroCheck } from './checks';
import type { Fields } from './flow';
import TextField from './TextField';

type Props = {
  fields: Fields;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onEdit: (field: keyof Fields, value: string) => void;
  onStart: (at: number) => void;
};

type Problem = Extract<IntroCheck, { ok: false }>;

const ERROR_ID = 'mc-intro-error';
const HELP_ID = 'mc-intro-help';

export default function IntroStep({ fields, headingRef, onEdit, onStart }: Props) {
  const [problem, setProblem] = useState<Problem | null>(null);
  const incomeRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  function edit(field: keyof Fields, value: string) {
    setProblem(null);
    onEdit(field, value);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = checkIntro(fields);
    if (!checked.ok) {
      setProblem(checked);
      (checked.field === 'monthlyIncome' ? incomeRef : codeRef).current?.focus();
      return;
    }
    onStart(event.timeStamp);
  }

  // The inputs carry no `name` on purpose. If the form is submitted before the script
  // has loaded, the browser then puts nothing, income included, into the address.
  return (
    <div className="mc-step mc-narrow mc-centered">
      <h1 className="mc-title" ref={headingRef} tabIndex={-1}>
        See where your money stands in <span className="grad">3 minutes.</span>
      </h1>
      <p className="mc-sub">Enter your monthly income and answer 15 questions. You get your numbers and one first step.</p>
      <form className="mc-form" onSubmit={onSubmit} noValidate>
        <div className="mc-money">
          <TextField
            ref={incomeRef}
            id="mc-income"
            label="Your monthly income, after tax"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="go"
            maxLength={24}
            required
            value={fields.monthlyIncome}
            onValue={(value) => edit('monthlyIncome', value)}
            invalid={problem?.field === 'monthlyIncome'}
            errorId={ERROR_ID}
            helpId={HELP_ID}
          />
          <div className="mc-field">
            <label className="mc-label" htmlFor="mc-currency">
              Currency
            </label>
            <select
              id="mc-currency"
              className="mc-input mc-select"
              value={fields.currencyChoice}
              onChange={(event) => edit('currencyChoice', event.target.value)}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
              <option value={OTHER_CURRENCY}>Other</option>
            </select>
          </div>
        </div>
        {fields.currencyChoice === OTHER_CURRENCY && (
          <TextField
            ref={codeRef}
            id="mc-currency-code"
            label="Three letter currency code"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={3}
            required
            value={fields.otherCurrency}
            onValue={(value) => edit('otherCurrency', value.toUpperCase())}
            invalid={problem?.field === 'otherCurrency'}
            errorId={ERROR_ID}
          />
        )}
        <p id={HELP_ID} className="mc-help">
          A rough number works. We use it only to calculate your result.
        </p>
        <p id={ERROR_ID} className="mc-error" role="alert">
          {problem?.error}
        </p>
        <button type="submit" className="pill-btn mc-submit">
          Start the Money Check
        </button>
      </form>
    </div>
  );
}
