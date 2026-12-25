type Part = { title: string; body: string };

const STEPS: Part[] = [
  { title: 'Fill up the form', body: 'Submit the sign-up form with a few details. The workshop is free.' },
  { title: 'Get your slot', body: 'We confirm your spot and send you the day, time and link.' },
];

const DEPOSIT: Part = {
  title: 'Want desk access?',
  body: 'Deposit $50 USD to your own BingX account with code JOINMAZAL and add your proof and UID to the form. This money stays yours, always.',
};

/** The steps to a seat, in order. The deposit is not one of them, so it stands apart under the list. */
export default function HowItWorks({ steps = STEPS, deposit = DEPOSIT }: { steps?: Part[]; deposit?: Part }) {
  return (
    <div id="how">
      <h2>How it works</h2>
      <ol className="wsteps">
        {steps.map((step) => (
          <li key={step.title}>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
      <div className="wdeposit">
        <h3>{deposit.title}</h3>
        <p>{deposit.body}</p>
      </div>
    </div>
  );
}
