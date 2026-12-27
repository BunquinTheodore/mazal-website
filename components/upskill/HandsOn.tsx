import Image from 'next/image';
import Reveal from '@/components/Reveal';

const TEACH = [
  { title: 'Trading, A to Z', body: 'We teach you hands-on, from A to Z, how to trade.' },
  {
    title: 'Skilled Web3 work',
    body: 'We teach you how to find opportunities and become a skilled worker, because the VA space is crowded.',
  },
  { title: 'Airdrop farming', body: 'We teach you how to farm airdrops, from scratch.' },
];

const PERKS = ['Vouchers', 'Perks', 'Merch', 'Coffee meetups'];

export default function HandsOn() {
  return (
    <section className="up-section">
      <div className="wrap up-split up-split-media">
        <Reveal as="div" className="rv up-photo up-media">
          <Image
            src="/assets/images/asset-086.jpg"
            alt="A MAZAL mentor guiding a member through a trade on a laptop"
            fill
            sizes="(max-width: 900px) 100vw, 45vw"
          />
        </Reveal>

        <Reveal as="div" className="rv">
          <p className="eyebrow">You don&rsquo;t need any more courses</p>
          <h2>
            You need someone to train you hands-on
          </h2>
          <p className="sub">Kaya what we do inside Mazal is:</p>
          <ul className="ticks up-teach">
            {TEACH.map((t) => (
              <li key={t.title}>
                <strong>{t.title}</strong>
                <p>{t.body}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <div className="wrap">
        <Reveal as="div" className="rv card up-perks">
          <div className="up-perks-copy">
            <h3>
              Hindi ka lang panalo sa course. <span className="g">Pati sa giveaways rin.</span>
            </h3>
            <p>
              Inside, you&rsquo;re not just gonna learn. Tututukan ka namin nang bongga.
            </p>
            <ul className="chips">
              {PERKS.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
          <div className="up-perks-photos">
            <div className="up-photo up-perks-photo">
              <Image src="/assets/images/asset-072.jpg" alt="Members holding a 1000 USDC winner board" fill sizes="(max-width: 900px) 50vw, 22vw" />
            </div>
            <div className="up-photo up-perks-photo">
              <Image src="/assets/images/asset-066.jpg" alt="MAZAL members at a community meetup" fill sizes="(max-width: 900px) 50vw, 22vw" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
