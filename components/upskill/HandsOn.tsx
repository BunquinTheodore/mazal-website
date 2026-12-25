import PhotoShow, { type Photo } from '@/components/PhotoShow';

const PHOTOS: Photo[] = [
  {
    src: '/assets/images/asset-079.jpg',
    alt: 'Mazal mentor talking one-on-one with a member',
  },
  {
    src: '/assets/images/asset-086.jpg',
    alt: 'A Mazal mentor guiding a member through a trade on a laptop',
  },
  {
    src: '/assets/images/asset-077.jpg',
    alt: 'A man in a bucket hat asking a question into a microphone',
  },
  {
    src: '/assets/images/asset-089.jpg',
    alt: 'Two speakers in a cafe, with a slide that says: You don’t trade alone',
  },
  {
    src: '/assets/images/asset-087.jpg',
    alt: 'A man looking at prices on his laptop',
  },
];

export default function HandsOn() {
  return (
    <section>
      <div className="wrap up-hands">
        <h2>You need someone to train you hands-on.</h2>
        <div>
          <p>
            You don&rsquo;t need any more courses. Maybe you learned from different mentors and hoarded free resources, but
            nothing happens.
          </p>
          <p>
            There are so many scammers and fake gurus out there. A good place to learn matters, with honest teaching and
            clear risk.
          </p>
          <p>There is no shortcut, and no results are promised.</p>
          <p className="up-perks">Members also get vouchers, perks, merch and coffee meetups.</p>
        </div>
        <PhotoShow photos={PHOTOS} label="Photos of hands-on training" sizes="(max-width: 719px) 100vw, (max-width: 1180px) 55vw, (max-width: 1735px) 640px, 960px" className="up-show" />
      </div>
    </section>
  );
}
