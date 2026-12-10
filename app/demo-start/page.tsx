import type { Metadata } from "next";
import DemoStart from "./DemoStart";

export const metadata: Metadata = {
  title: "Opening the demo · CarMatch AI",
  robots: { index: false, follow: false },
};

export default function DemoStartPage() {
  return (
    <div className="container auth-page">
      <DemoStart />
    </div>
  );
}
