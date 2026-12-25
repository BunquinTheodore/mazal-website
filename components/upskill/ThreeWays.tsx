const WAYS = [
  {
    title: 'Crypto trading',
    body: 'Learn to analyze the market on both sides: reading charts, planning trades and managing risk. We teach you hands-on, from A to Z. Trading carries risk.',
  },
  {
    title: 'Crypto airdrops',
    body: 'Learn how to research airdrops and tell high quality projects from low quality ones. We teach you how to farm them, from scratch. It takes your time and effort.',
  },
  {
    title: 'Crypto jobs',
    body: 'Learn about working in the Web3 industry: customer service, finance, engineering, and more. We teach you how to find opportunities and become a skilled worker, because the VA space is crowded.',
  },
];

export default function ThreeWays() {
  return (
    <section id="ways">
      <div className="wrap">
        <h2>3 ways to build crypto skills.</h2>
        <p className="up-lead">Learn them step by step, on your own schedule, from a phone or a laptop.</p>
        <ul className="up-ways">
          {WAYS.map(({ title, body }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
