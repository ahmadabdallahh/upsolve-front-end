import { Brain, Lightbulb, ListChecks, Pulse } from "@phosphor-icons/react";

const features = [
  {
    icon: Pulse,
    title: "Performance Analytics",
    body: "Understand your solving patterns and track rating progress over time.",
  },
  {
    icon: ListChecks,
    title: "Smart Problem Tracking",
    body: "Organize problems, monitor your activity, and stay consistent.",
  },
  {
    icon: Brain,
    title: "Skill Intelligence",
    body: "Discover your strengths and identify topics that need improvement.",
  },
  {
    icon: Lightbulb,
    title: "Training Insights",
    body: "Turn your practice history into actionable next moves.",
  },
];

export function FeaturesSection() {
  return (
    <section className="sect" id="v7-features" data-reveal>
      <div className="wrap">
        <div className="shead">
          <h2>Everything you need to improve</h2>
          <p>Four tools, one loop. Hover any card to see what it is for.</p>
        </div>
        <div className="rail">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article className="fcard rv" key={feature.title}>
                <div className="fcard-core">
                  <div className="fic">
                    <Icon size={22} weight="light" aria-hidden />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
