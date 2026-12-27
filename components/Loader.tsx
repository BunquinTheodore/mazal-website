/* LOADER. The markup of the loading screen; its styles are the marked block at the top of app/globals.css and the notes
   are in public/brand/index.html. No script: it ends by itself after 1.2 s, or .4 s with reduced motion. */
export default function Loader() {
  return (
    <div className="ld" aria-hidden="true">
      <i className="ld-dark" />
      <div className="ld-glass">
        <img src="/brand/img/ld_m.webp" width="520" height="634" alt="" />
        <i />
      </div>
      <i className="ld-head" />
      <div className="ld-fly">
        <div className="ld-mark">
          <i />
        </div>
      </div>
    </div>
  );
}
