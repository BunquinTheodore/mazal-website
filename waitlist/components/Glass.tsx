import mark from '@/public/glass/mark.webp';
import markSmall from '@/public/glass/mark-600.webp';
import question from '@/public/glass/question.webp';
import questionSmall from '@/public/glass/question-560.webp';

const RENDERS = {
  mark: { large: mark, small: markSmall },
  question: { large: question, small: questionSmall },
} as const;

/** The one glass object on a page. Decoration only, so it has no text alternative. */
export default function Glass({ name }: { name: keyof typeof RENDERS }) {
  const { large, small } = RENDERS[name];
  return (
    <div className="glass" aria-hidden="true">
      {/* Plain img with ready-made sizes: nothing goes through the image optimizer. */}
      <img
        className="glass-object"
        src={large.src}
        srcSet={`${small.src} ${small.width}w, ${large.src} ${large.width}w`}
        sizes="(min-width: 900px) 40vw, 50vw"
        width={large.width}
        height={large.height}
        alt=""
      />
    </div>
  );
}
