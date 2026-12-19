import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { plans } from "../../data/plans.js";

export default function Pricing() {
  return (
    <>
      <section className="hero-bg">
        <div className="container-page py-16 text-center sm:py-20">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Simple <span className="gradient-text">pricing</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            OmniBuddy is free to use today. No payments are taken on this website.
          </p>
        </div>
      </section>

      <section className="container-page pb-16">
        <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`card flex flex-col p-6 ${plan.status === "planned" ? "opacity-80" : "border-brand/40"}`}
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-ink">{plan.name}</h2>
                {plan.status === "planned" && <span className="badge">Planned</span>}
              </div>
              <p className="mt-3 text-3xl font-extrabold text-ink">{plan.price}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{plan.description}</p>

              <ul className="mt-5 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-ink">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              {plan.cta && (
                <Link to={plan.cta.to} className="btn btn-primary mt-6">
                  {plan.cta.label}
                </Link>
              )}
            </div>
          ))}
        </div>
        <p className="mx-auto mt-6 max-w-xl text-center text-xs text-ink-soft">
          Fair-use limits apply to protect the service for everyone. Plans can change before any
          paid plan is offered.
        </p>
      </section>
    </>
  );
}