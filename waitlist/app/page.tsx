import Lockup from '@/components/Lockup';
import Splash from '@/components/Splash';
import Waitlist from '@/components/Waitlist';

export default function Page() {
  return (
    <>
      <Splash />
      <main className="page first">
        <Lockup />
        <Waitlist />
      </main>
    </>
  );
}
