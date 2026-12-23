/**
 * Slow drops of coloured light behind the public pages. The signed-in app keeps a still wallpaper:
 * there, the sidebar and header would have to re-blur every frame of a moving one.
 */
export function Orbs() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-1 overflow-hidden">
      <span className="orb left-[-8%] top-[12%] size-[34rem] bg-primary-300 [animation-duration:26s]" />
      <span className="orb right-[-10%] top-[-6%] size-[30rem] bg-secondary-300 [animation-delay:-9s] [animation-duration:32s]" />
      <span className="orb bottom-[-14%] left-[38%] size-[32rem] bg-rival-300 [animation-delay:-17s] [animation-duration:38s]" />
    </div>
  );
}
