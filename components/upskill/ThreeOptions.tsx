import { KIT_HREF, DISCORD_URL } from './links';

export default function ThreeOptions() {
  return (
    <section>
      <div className="wrap up-options">
        <div>
          <h2>Libre ang pag-aaral.</h2>
          <p className="up-lead">You have 3 ways to learn all of this.</p>
          <ul className="up-others">
            <li>
              <h3>Learn alone</h3>
              <p>Learn everything alone, for free. Walang guidance, walang step 1. You are on your own.</p>
            </li>
            <li>
              <h3>Pay another coach</h3>
              <p>Learn from a different coach who asks you to buy their book for Php 5K.</p>
            </li>
          </ul>
        </div>
        <div className="card up-ours">
          <h3>One program, with Mazal</h3>
          <p>Learn everything in one program, guided for months, inside the community.</p>
          <div className="herobtns">
            <a className="btn" href={KIT_HREF}>Get the free kit</a>
            <a className="btn ghost" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
              Open the Discord
            </a>
          </div>
          <p className="up-note">
            Learning, workshops and community are free. Analyst setups and mentorship need a funded account.
          </p>
        </div>
      </div>
    </section>
  );
}
