import Image from 'next/image';
import Reveal from '@/components/Reveal';

export type Photo = {
  src: string;
  alt: string;
};

export function WorkshopPhoto({ photo, className, sizes }: { photo: Photo; className: string; sizes: string }) {
  return (
    <div className={`wphoto ${className}`}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} />
    </div>
  );
}

export default function PhotoGallery({ hero, grid }: { hero: Photo; grid: Photo[] }) {
  return (
    <>
      <Reveal as="div" className="wrap rv">
        <WorkshopPhoto photo={hero} className="ph-hero" sizes="(max-width: 1236px) 100vw, 1180px" />
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="wgal-grid">
          {grid.map((photo) => (
            <WorkshopPhoto photo={photo} className="ph-grid" sizes="(max-width: 820px) 50vw, 390px" key={photo.src} />
          ))}
        </div>
      </Reveal>
    </>
  );
}
