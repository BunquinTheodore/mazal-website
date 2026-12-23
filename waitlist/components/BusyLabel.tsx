type Props = { busy: boolean; rest: string; working: string };

/** The words on a button that sends something. Both are laid out, so the button never changes width. */
export default function BusyLabel({ busy, rest, working }: Props) {
  return (
    <>
      <span className="btn-label" data-on={!busy}>{rest}</span>
      <span className="btn-label" data-busy="true" data-on={busy}>{working}</span>
    </>
  );
}
