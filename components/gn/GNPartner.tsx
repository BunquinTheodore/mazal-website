const REASONS = [
  {
    title: 'Proven Media Reach',
    body: 'Our past events have earned extensive media coverage, putting our partners in front of the right audiences.',
  },
  {
    title: 'A Network That Runs Deep',
    body: 'We’re partnered with 50+ Web3 communities, media outlets, trading communities, and the top KOLs across the country.',
  },
  {
    title: 'Flagship Level Experience',
    body: 'We’ve hosted and organized events at major global flagships including TOKEN2049, Amsterdam Web3, and many more.',
  },
  {
    title: 'Ideas That Actually Land',
    body: 'We bring a wide range of creative ideas and best in class activation delivery, built to make an impact, not just fill a room.',
  },
];

export default function GNPartner() {
  return (
    <section id="gn-partner">
      <div className="wrap gc-partner">
        <div>
          <h2>Want to partner with us?</h2>
          <p>From concept to execution, let&rsquo;s talk about how GN Club can turn your next activation into a movement.</p>
          <a className="btn" id="gnBookBtn" href="https://calendar.app.google/FEY9QLxYfq7FTqNp6" target="_blank" rel="noopener noreferrer">
            Book a Meeting
          </a>
        </div>
        <ul className="gc-reasons">
          {REASONS.map(({ title, body }) => (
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
