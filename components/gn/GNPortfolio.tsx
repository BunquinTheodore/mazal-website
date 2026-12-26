import type { Photo } from '@/components/PhotoShow';
import EventPhotos from './EventPhotos';

type Event = {
  name: string;
  /** Only for what was a first in the country. */
  tag?: string;
  body: string;
  photos: Photo[];
  /** The two trading events stand in front, with larger photos. */
  big?: boolean;
};

const photo = (n: string, alt: string): Photo => ({ src: `/assets/images/asset-${n}.jpg`, alt });

const EVENTS: Event[] = [
  {
    name: 'bull vs bear',
    tag: 'The Philippines’ first ever live trading event',
    body: 'The country’s top trading communities went head to head, powered by the Paradex platform, with 1,000 USDC on the line for the champion.',
    big: true,
    photos: [
      photo('069', 'Seven people around the 1000 USDC winner board of Bull vs Bear'),
      photo('071', 'Traders at their laptops in front of a wall with a live chart'),
      photo('011', 'An audience facing a row of traders at a long table'),
      photo('070', 'Traders side by side at one long table, with price charts on the wall'),
    ],
  },
  {
    name: 'OKX major trading competition',
    body: 'A high stakes battle showcasing the full power of OKX’s DEX capabilities, backed by a 2,000 USDC prize pool. Fifty traders entered the qualifiers. Only eight made it to the final arena.',
    big: true,
    photos: [
      photo('072', 'Six people around the 1000 USDC winner board of Trading Battlegrounds'),
      photo('009', 'A row of traders at a long table under OKX and GN Club banners'),
      photo('062', 'A trader with glasses looking at his laptop'),
      photo('074', 'A group laughing and pointing next to a screen with the OKX Wallet and GN Club logos'),
    ],
  },
  {
    name: 'GN Club × PizzaDAO: BTC pizza day',
    body: 'In partnership with PizzaDAO, we celebrated Bitcoin Pizza Day by feeding the community: 500 pizza boxes delivered across 30 cities, in collaboration with our partners at Anytime Fitness.',
    photos: [
      photo('081', 'A group in a gym with open pizza boxes and a Global Pizza Party poster'),
      photo('082', 'Six people in a gym, each holding a pizza box'),
      photo('080', 'A fitness class lined up with pizza boxes'),
    ],
  },
  {
    name: 'GN Club pizza party',
    body: 'We opened the doors and brought the entire Philippine Web3 scene together under one roof. Every community, one celebration, honoring BTC Pizza Day.',
    photos: [
      photo('066', 'Guests smiling into the camera in front of a crowd'),
      photo('008', 'A group of friends laughing into the camera at a party'),
      photo('085', 'A crowd with their hands in the air'),
      photo('084', 'Two women taking a photo with a phone in the crowd'),
    ],
  },
  {
    name: 'education initiatives',
    body: 'We partner with schools for weekly blockchain education, join community initiatives like donation drives, judge hackathons, and deliver workshops at major events across the Philippines.',
    photos: [
      photo('067', 'A speaker with a microphone in front of a full hall at the Technological University of the Philippines'),
      photo('075', 'A speaker with a microphone and a cap in front of a seated audience'),
      photo('076', 'A speaker with a microphone between two blocks of seats'),
    ],
  },
  {
    name: 'trading bootcamps',
    body: 'Intensive and hands on. Our bootcamps take members from the fundamentals to real market confidence, with the structure, mentorship, and practice to step into the market prepared.',
    photos: [
      photo('079', 'Two people in a one on one talk'),
      photo('077', 'A man in a bucket hat asking a question into a microphone'),
      photo('065', 'Two people standing at a table, talking to others at a laptop'),
      photo('078', 'Five people at a table, some of them waving'),
    ],
  },
  {
    name: 'trading workshops',
    body: 'Monthly live trading workshops for communities that want to level up together. Real strategies, real market breakdowns, real questions answered.',
    photos: [
      photo('086', 'A man speaking into a microphone at a table with a laptop'),
      photo('064', 'People in the audience watching, one of them clapping'),
      photo('087', 'A man looking at prices on his laptop'),
      photo('088', 'A laptop screen with a candlestick chart and an order form'),
    ],
  },
  {
    name: 'community podcast',
    body: 'The country’s top blockchain KOLs at one table for honest, unfiltered conversations on finance, markets, and everything in between. Hosted from within our in house community.',
    photos: [
      photo('092', 'A man speaking into a microphone on a sofa, next to a woman'),
      photo('091', 'Five men seated on a stage, one of them speaking into a microphone'),
      photo('093', 'Three people seated on a stage, one of them speaking into a microphone'),
      photo('090', 'Three people at a table in front of the screen of an information technology conference'),
    ],
  },
  {
    name: 'in house community monthly coffee sessions',
    body: 'Every month, GN Club sits down with the community that started it all. Real talk, shared wins, and a moment to give back to the core members who make GN Club what it is.',
    photos: [
      photo('089', 'Two speakers in a cafe, with a slide that says: You don’t trade alone'),
      photo('068', 'Caps and a bag on a cafe table, with people at the tables behind them'),
    ],
  },
  {
    name: 'monthly sporting events',
    body: 'GN Club isn’t just about screens and charts. Every month we bring the community together through sport. Same crew, new game every time.',
    photos: [
      photo('097', 'A group of players holding pickleball paddles'),
      photo('095', 'A large group of players on a pickleball court'),
      photo('094', 'Players sitting together next to a pickleball court'),
      photo('096', 'Two players holding up their pickleball paddles'),
    ],
  },
  {
    name: 'tech run 2026',
    tag: 'The Philippines’ first tech run pub',
    body: 'Tech Run 2026 brings together BPOs, telcos, blockchain companies, and fintech innovators to connect as real people over a shared finish line.',
    photos: [],
  },
];

export default function GNPortfolio() {
  return (
    <section id="gn-portfolio">
      <div className="wrap">
        <h2>What we&rsquo;ve built with the community.</h2>
        <ul className="gc-events">
          {EVENTS.map(({ name, tag, body, photos, big }) => (
            <li className={big ? 'gc-event gc-big' : 'gc-event'} key={name}>
              <div className="gc-text">
                <h3>{name}</h3>
                {tag && <p className="gc-tag">{tag}</p>}
                <p className="gc-body">{body}</p>
              </div>
              {photos.length > 0 ? (
                <EventPhotos
                  photos={photos}
                  shape={big ? '3 / 2' : '1000 / 573'}
                  label={`Photos of ${name}`}
                  sizes={`(max-width: 640px) 100vw, (max-width: 999px) 50vw, ${big ? '(max-width: 1735px) 574px, 904px' : '(max-width: 1735px) 373px, 592px'}`}
                />
              ) : (
                <p className="gc-soon">Coming soon. Stay tuned.</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
