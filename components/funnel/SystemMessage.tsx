import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { checkHref, DISCORD_URL } from './links';
import './funnel.css';

type Path = {
  title: string;
  body: string;
  link: { href: string; label: string; external?: boolean };
};

const PATHS: readonly Path[] = [
  {
    title: 'Starting out',
    body: 'You earn, and you are not sure what your money should do next. Begin with free lessons and people who answer when you ask.',
    link: { href: checkHref('home-path'), label: 'Take the Money Check' },
  },
  {
    title: 'Working abroad',
    body: 'You earn overseas and want to learn without gambling what you worked hard for. Start with clear risk rules.',
    link: { href: DISCORD_URL, label: 'Join the free Discord', external: true },
  },
  {
    title: 'Already trading',
    body: 'You have followed signals or copy trading and still have no system of your own. Build one, then lock it in.',
    link: { href: '#access', label: 'See how access works' },
  },
];

export default function SystemMessage() {
  return (
    <section id="system">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">How MAZAL helps</span>
        <h2 className="fn-heading">
          <Words>
            Signals give you trades. <span className="g fn-line">MAZAL helps you build a system.</span>
          </Words>
        </h2>
      </Reveal>
      <Reveal as="div" className="wrap aboutgrid rv">
        {PATHS.map((path) => (
          <div className="card fn-card fn-path" key={path.title}>
            <h3>{path.title}</h3>
            <p>{path.body}</p>
            <a
              className="fn-link"
              href={path.link.href}
              {...(path.link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {path.link.label}
            </a>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
