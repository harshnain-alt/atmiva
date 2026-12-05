const STEPS = [
  {
    number: "01",
    title: "Fill",
    body: "Water to the line, then four to six drops of oil. No wax to melt, no gas canister, nothing to light.",
  },
  {
    number: "02",
    title: "Power on",
    body: "One button. Ultrasonic vibration turns the water into a cool mist that runs for hours on a single fill.",
  },
  {
    number: "03",
    title: "Breathe",
    body: "Safe to leave running while you sleep or step out. No open flame, no aerosol propellant, no scorch mark on someone else's furniture.",
  },
];

export function HowItWorks() {
  return (
    <div>
      <p className="eyebrow">How it works</p>
      <h2 className="mt-3 max-w-xl text-display-md text-ink text-balance">
        Three steps, and none of them involve a lighter.
      </h2>

      <ol className="mt-10 grid gap-x-8 gap-y-9 sm:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.number} className="relative">
            {/* Mist rings sit behind the step number — the motif carrying
                through from the hero. */}
            <div className="relative mb-5 h-16 w-16">
              <div aria-hidden className="mist-rings absolute -inset-4" />
              <span className="numeric relative flex h-16 w-16 items-center justify-center rounded-full border border-line bg-surface text-[1.05rem] font-semibold text-accent-deep">
                {step.number}
              </span>
            </div>
            <h3 className="font-display text-xl font-semibold text-ink">{step.title}</h3>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft text-pretty">{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
