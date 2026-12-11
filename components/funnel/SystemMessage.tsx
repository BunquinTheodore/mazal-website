import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { checkHref, DISCORD_URL } from './links';
import '@/components/home/home.css';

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

/** Three reader paths as one ruled index row, directly under the hero. */
export default function SystemMessage() {
  return (
    <section id="who" className="hx-dark">
      <div className="wrap">
        <Reveal as="div" className="rv hx-head">
          <p className="hx-label">Who it&rsquo;s for</p>
          <h2 className="hx-h2">
            <Words>
              Which of these <span className="g">is you?</span>
            </Words>
          </h2>
        </Reveal>
        <Reveal as="ol" className="rv hx-paths hx-stagger">
          {PATHS.map((path, i) => (
            <li className="hx-path" key={path.title} style={{ ['--i' as string]: i }}>
              <span className="hx-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3>{path.title}</h3>
              <p>{path.body}</p>
              <a
                className="fn-link"
                href={path.link.href}
                {...(path.link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {path.link.label}
              </a>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
