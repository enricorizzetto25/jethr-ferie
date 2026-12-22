/** Barra di sistema in basso, solo nel telefono disegnato. Resta sopra i drawer. */
export function HomeIndicator() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-[2147483000] flex h-6 items-end justify-center pb-2">
      <span className="h-[5px] w-[139px] rounded-full bg-foreground" />
    </div>
  )
}
