import Reveal from '@/components/Reveal';
import Words from '@/components/Words';

const PAINS = [
  'You learned from different mentors and hoarded free resources, but nothing happens, ever.',
  "You're done clapping for others. You keep wondering, kelan kaya ako?",
  'Learning a new skill feels overwhelming. I know, and it keeps delaying your growth.',
];

export default function RealityCheck() {
  return (
    <section className="up-section">
      <div className="wrap up-split">
        <Reveal as="div" className="rv">
          <span className="up-kicker">This isn&rsquo;t a secret but...</span>
          <h2>
            <Words>
              Prices are rising. <span className="g">Learning new skills</span> can help.
            </Words>
          </h2>
        </Reveal>

        <Reveal as="div" className="rv up-prose">
          <p>
            There are so many scammers and fake gurus out there. A good place to learn matters, with honest
            teaching and clear risk.
          </p>
          <p>
            Skills in trading and Web3 can be learned step by step, from a phone or a laptop.
          </p>
          <p className="up-prose-strong">And we&rsquo;re sharing this because you could learn it too. No results are promised.</p>
        </Reveal>
      </div>

      <div className="wrap">
        <Reveal as="div" className="rv up-pain-head">
          <h3 className="up-h3">There is no shortcut.</h3>
          <p className="sub">This is you. You want to upskill, but you don&rsquo;t know where to start.</p>
        </Reveal>
        <div className="up-pains">
          {PAINS.map((p, i) => (
            <Reveal as="div" className="rv card up-pain" key={p}>
              <span className="up-pain-mark" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <p>{p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
