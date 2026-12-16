import { ChartLine, Link as LinkIcon, TrendUp } from "@phosphor-icons/react";

const steps = [
  {
    label: "Connect",
    icon: LinkIcon,
    title: "Connect Your Profile",
    body: "Add your Codeforces handle to start your training loop.",
  },
  {
    label: "Analyze",
    icon: ChartLine,
    title: "Analyze Your Progress",
    body: "Review activity, topic strengths, and difficulty patterns from real submissions.",
  },
  {
    label: "Improve",
    icon: TrendUp,
    title: "Improve Consistently",
    body: "Follow evidence-backed insights and make better training decisions.",
  },
];

export function StepsSection() {
  return (
    <section className="pinsec" id="v7-how">
      <div className="panwrap" data-reveal role="region" aria-labelledby="v7-how-title" tabIndex={0}>
        <div className="panhead wrap">
          <div>
            <h2 id="v7-how-title">How it works</h2>
            <p className="panhead-sub">Three moves, repeated</p>
          </div>
          <span className="hint">scroll to advance</span>
        </div>
        <div className="pantrack">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article className="slide" key={step.label}>
                <div className="slide-core">
                  <div className="slab">
                    <span>{step.label}</span>
                    <Icon size={20} weight="light" aria-hidden />
                  </div>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                    <div className="sline" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
