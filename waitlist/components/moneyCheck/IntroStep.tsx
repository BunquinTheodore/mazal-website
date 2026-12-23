'use client';

import { useRef, useState, type FormEvent, type RefObject } from 'react';
import { CURRENCIES } from '@/lib/moneyCheck/questions';
import Problem from '../Problem';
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

const INCOME_ERROR_ID = 'mc-income-error';
const CODE_ERROR_ID = 'mc-code-error';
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

  const incomeProblem = problem?.field === 'monthlyIncome' ? problem.error : null;
  const codeProblem = problem?.field === 'otherCurrency' ? problem.error : null;

  // The inputs carry no `name` on purpose. If the form is submitted before the script
  // has loaded, the browser then puts nothing, income included, into the address.
  return (
    <div className="mc-step">
      <h1 className="mc-title" ref={headingRef} tabIndex={-1}>
        See where your money stands in 3 minutes.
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
            invalid={incomeProblem !== null}
            errorId={INCOME_ERROR_ID}
            helpId={HELP_ID}
          />
          <div className="mc-field mc-currency">
            <label className="mc-label" htmlFor="mc-currency">
              Currency
            </label>
            <span className="mc-select-box">
              <select
                id="mc-currency"
                className="field mc-select"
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
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3.5 6 8 10.5 12.5 6" />
              </svg>
            </span>
          </div>
          <div className="mc-note slot" data-problem={incomeProblem !== null}>
            <p id={HELP_ID} className="mc-help">
              A rough number works. We use it only to calculate your result.
            </p>
            <Problem id={INCOME_ERROR_ID} message={incomeProblem} />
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
            invalid={codeProblem !== null}
            errorId={CODE_ERROR_ID}
            error={codeProblem}
          />
        )}
        <button type="submit" className="btn mc-submit">
          Start the Money Check
        </button>
      </form>
    </div>
  );
}
