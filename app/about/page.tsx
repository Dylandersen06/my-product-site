import type { Metadata } from "next";
import Link from "next/link";
import { CARS } from "@/lib/cars";

export const metadata: Metadata = {
  title: "About | CarMatch AI by Dylan Andersen",
  description: "Why Dylan Andersen built CarMatch AI at Penn State: car recommendations based on your life, not a salesperson.",
};

const FEATURES = [
  { title: "Built around your life", body: "Share your commute, your family, your budget and how you spend your weekends. No car knowledge needed." },
  { title: "No sales pitch", body: "Recommendations come from the data, not from someone trying to sell you whatever is on the lot." },
  { title: "The full picture", body: "Every pick comes with safety and reliability ratings and what the car will really cost you to own." },
];

export default function AboutPage() {
  return (
    <div className="container about-page">
      <span className="eyebrow">About CarMatch AI</span>
      <h1>Why I built it</h1>
      <p className="lead">
        This past semester at Penn State, I had the opportunity to build a live, working app that would help the
        average person. I&rsquo;ve always been into cars, so I built CarMatch AI.
      </p>
      <p>
        Buying a car usually means knowing a lot about cars or trusting a salesperson. CarMatch AI takes what you
        share about your life and recommends the cars that fit your needs, from {CARS.length} 2025 models. All you
        have to tell it is what you do. It takes that and finds the right car, with safety, reliability and cost for
        every one.
      </p>

      <ul className="about-features">
        {FEATURES.map((f) => (
          <li key={f.title}>
            <h2>{f.title}</h2>
            <p>{f.body}</p>
          </li>
        ))}
      </ul>

      <div className="account-actions">
        <Link href="/advisor" className="button button-primary button-lg">
          Try the AI advisor
        </Link>
        <Link href="/#search" className="button button-outline button-lg">
          Search cars
        </Link>
      </div>
      <p className="about-signoff">Dylan Andersen</p>
    </div>
  );
}
