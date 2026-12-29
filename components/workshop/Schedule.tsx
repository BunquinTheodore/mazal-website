import Reveal from '@/components/Reveal';

export default function Schedule() {
  return (
    <section id="schedule">
      <Reveal as="div" className="wrap rv">
        <div className="sched-row">
          <div><b>Day</b>Every Saturday</div>
          <div><b>Time</b>8PM PHT</div>
          <div>
            <b>Where</b>
            <a href="https://discord.com/invite/joinmazal" target="_blank" rel="noopener">Mazal Discord</a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
