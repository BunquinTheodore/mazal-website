'use client';

import { useReducer } from 'react';
import { buildRequest } from './checks';
import { flowReducer, initialState, shouldWarnBeforeLeave, stepKey, type Fields } from './flow';
import GateStep from './GateStep';
import { useLeaveWarning, useStepFocus } from './hooks';
import IntroStep from './IntroStep';
import QuestionStep from './QuestionStep';
import ResultView from './ResultView';

/** The whole Money Check: intro, questions, gate, result. Nothing is kept after the page closes. */
export default function CheckFlow() {
  const [state, dispatch] = useReducer(flowReducer, initialState);
  const headingRef = useStepFocus(stepKey(state.step));
  useLeaveWarning(shouldWarnBeforeLeave(state));

  const { step, fields } = state;
  const onEdit = (field: keyof Fields, value: string) => dispatch({ type: 'edit', field, value });
  const onBack = (at: number) => dispatch({ type: 'back', at });

  switch (step.phase) {
    case 'intro':
      return (
        <IntroStep
          fields={fields}
          headingRef={headingRef}
          onEdit={onEdit}
          onStart={(at) => dispatch({ type: 'start', at })}
        />
      );
    case 'question':
      return (
        <QuestionStep
          index={step.index}
          selected={state.answers[step.index]}
          headingRef={headingRef}
          onAnswer={(index, letter, at) => dispatch({ type: 'answer', index, letter, at })}
          onBack={onBack}
        />
      );
    case 'gate':
      return (
        <GateStep
          fields={fields}
          headingRef={headingRef}
          onEdit={onEdit}
          onBack={onBack}
          makeRequest={(company) => buildRequest(state, company)}
          onSuccess={(result, confirmationSent) =>
            dispatch({ type: 'succeed', result, confirmationSent, at: performance.now() })
          }
        />
      );
    case 'result':
      return (
        <ResultView
          firstName={fields.firstName}
          result={step.result}
          confirmationSent={step.confirmationSent}
          headingRef={headingRef}
          onRestart={(at) => dispatch({ type: 'restart', at })}
        />
      );
  }
}
