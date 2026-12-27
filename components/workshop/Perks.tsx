import Reveal from '@/components/Reveal';

export default function Perks() {
  return (
    <section id="perks">
      <Reveal as="div" className="wrap center rv">
        <p className="eyebrow">Bonus</p>
        <h2>More than just the workshop</h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="wperk">
          <p className="todo-badge">TODO: perk details</p>
          <p>Filling out the sign-up form makes you eligible for our merch giveaway and VIP perks. Exact prizes, eligibility windows, and how winners are chosen are being finalized. Details will be shared with everyone who signs up.</p>
        </div>
      </Reveal>
    </section>
  );
}
