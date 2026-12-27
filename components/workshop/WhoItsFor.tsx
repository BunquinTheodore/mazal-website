import Reveal from '@/components/Reveal';

export default function WhoItsFor({
  items,
}: {
  items: string[];
}) {
  return (
    <section id="who">
      <Reveal as="div" className="wrap center rv">
        <p className="eyebrow">Who it&rsquo;s for</p>
        <h2>Start exactly where you are</h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <ul className="wlist">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
