'use client';

import { useEffect, useReducer, useRef } from 'react';
import type { CheckRequest } from '@/lib/moneyCheck/api';
import { QUESTIONS } from '@/lib/moneyCheck/questions';
import { buildRequest } from './checks';
import { flowReducer, initialState, shouldWarnBeforeLeave, stepKey, type Fields, type Step } from './flow';
import { sendFunnelEvent } from './funnelEvents';
import GateStep from './GateStep';
import { useLeaveWarning, useSourceTag, useStepDirection, useStepFocus } from './hooks';
import IntroStep from './IntroStep';
import QuestionStep from './QuestionStep';
import ResultView from './ResultView';

/** Adds the page's source tag, when there is one, to the request. */
const withSource = (request: CheckRequest | null, src: string | null): CheckRequest | null =>
  request && src ? { ...request, src } : request;

/** Where a step sits in the flow, counted from the intro. */
function positionOf(step: Step): number {
  if (step.phase === 'intro') return 0;
  if (step.phase === 'question') return step.index + 1;
  return QUESTIONS.length + (step.phase === 'gate' ? 1 : 2);
}

/** The whole Money Check: intro, questions, gate, result. Nothing is kept after the page closes. */
export default function CheckFlow() {
  const [state, dispatch] = useReducer(flowReducer, initialState);
  const headingRef = useStepFocus(stepKey(state.step));
  const direction = useStepDirection(positionOf(state.step));
  useLeaveWarning(shouldWarnBeforeLeave(state));
  const sourceTag = useSourceTag();
  const gateCounted = useRef(false);

  // Counted once per run through the quiz, however often the visitor goes back to the email step.
  const atGate = state.step.phase === 'gate';
  useEffect(() => {
    if (!atGate || gateCounted.current) return;
    gateCounted.current = true;
    sendFunnelEvent('gate', sourceTag.current);
  }, [atGate, sourceTag]);

  function onStart(at: number) {
    // Only a press the quiz accepts counts, not a tap swallowed by the tap lock.
    if (flowReducer(state, { type: 'start', at }).step.phase === 'intro') return;
    gateCounted.current = false;
    sendFunnelEvent('start', sourceTag.current);
    dispatch({ type: 'start', at });
  }

  const { step, fields } = state;
  const onEdit = (field: keyof Fields, value: string) => dispatch({ type: 'edit', field, value });
  const onBack = (at: number) => dispatch({ type: 'back', at });

  return (
    <div className="mc" data-dir={direction}>
      {step.phase === 'intro' && (
        <IntroStep fields={fields} headingRef={headingRef} onEdit={onEdit} onStart={onStart} />
      )}
      {step.phase === 'question' && (
        <QuestionStep
          index={step.index}
          selected={state.answers[step.index]}
          headingRef={headingRef}
          onAnswer={(index, letter, at) => dispatch({ type: 'answer', index, letter, at })}
          onBack={onBack}
        />
      )}
      {step.phase === 'gate' && (
        <GateStep
          fields={fields}
          headingRef={headingRef}
          onEdit={onEdit}
          onBack={onBack}
          makeRequest={(company) => withSource(buildRequest(state, company), sourceTag.current)}
          onSuccess={(result, confirmationSent) =>
            dispatch({ type: 'succeed', result, confirmationSent, at: performance.now() })
          }
        />
      )}
      {step.phase === 'result' && (
        <ResultView
          firstName={fields.firstName}
          result={step.result}
          confirmationSent={step.confirmationSent}
          headingRef={headingRef}
          onRestart={(at) => dispatch({ type: 'restart', at })}
        />
      )}
    </div>
  );
}
