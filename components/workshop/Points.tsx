/** A headline with a few short lines under it. */
export default function Points({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2>{title}</h2>
      <ul className="rows">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}
