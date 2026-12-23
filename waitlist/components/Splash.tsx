import glass from '@/public/glass/mark-600.webp';

/**
 * Loading screen, the same one as the main site (public/brand/index.html). Light passes through the
 * glass M and leaves the white mark on its face. The mark flies to its place in the header, the glass
 * goes into the gift, and the page is lit from left to right. Styles only ("loading" in globals.css),
 * so it leaves on its own if scripts are slow or blocked.
 */
export default function Splash() {
  return (
    <div className="splash" aria-hidden="true">
      <i className="splash-dark" />
      <div className="splash-glass">
        <img src={glass.src} width={glass.width} height={glass.height} fetchPriority="high" alt="" />
        <i />
      </div>
      <div className="splash-fly">
        <div className="splash-mark"><i /></div>
      </div>
    </div>
  );
}
