import { render } from "@testing-library/react";
import AppProvider from "./AppProvider";
import Shell from "./Shell";

// jsdom has no WebGL: say so quietly, so the room falls back to its CSS window.
HTMLCanvasElement.prototype.getContext = () => null;

// The whole editor, as the person sees it. `initial` is { view, params }.
export function mount({ initial = { view: "write" }, ...props } = {}) {
  return render(
    <AppProvider initial={initial} {...props}>
      <Shell />
    </AppProvider>
  );
}

export const sampleResume = {
  mode: "professional",
  info: { name: "Maya Okafor", subtitle: "Product Manager", email: "maya@example.com" },
  experience: [
    { postname: "Senior Product Manager", company: "Ledgerline", from: "Apr 2022", to: "Present", expdesc: "Own invoicing.\nCut failed payments." },
    { postname: "Product Manager", company: "Tillpoint", from: "Jun 2019", to: "Mar 2022", expdesc: "Launched onboarding." },
    { postname: "Business Analyst", company: "Northbank", from: "Sep 2017", to: "May 2019", expdesc: "Built reporting." },
  ],
  education: [{ degree: "BSc Economics", school: "University of Leeds", from: "2014", to: "2017", description: "" }],
  skills: ["SQL", "Roadmapping"],
};

export const seed = (resume = sampleResume) => localStorage.setItem("resume:v2", JSON.stringify(resume));
