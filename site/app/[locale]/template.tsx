/**
 * Each page fades and rises in when you navigate to it. A CSS animation (not script) so the page
 * is never hidden while scripts load; reduced-motion users get no animation (see globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-[fadeIn_0.45s_cubic-bezier(0.22,1,0.36,1)]">{children}</div>;
}
