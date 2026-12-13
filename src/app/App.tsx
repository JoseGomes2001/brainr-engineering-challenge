import { useState } from "react";
import { FormRenderer } from "../shared/forms/FormRenderer";

type Screen = "production-order" | "quality-inspection";

export function App() {
  const [screen, setScreen] = useState<Screen>("production-order");
  const tenant = new URLSearchParams(window.location.search).get('tenant') ?? undefined;
  return (
    <div className="layout">
      <header className="shellbar">
        <img className="shellbar-logo" src="/brainr-logo.svg" alt="BRAINR" />
      </header>

      <nav className="tabs">
        <button
          type="button"
          className={screen === "production-order" ? "tab active" : "tab"}
          onClick={() => setScreen("production-order")}
        >
          Production Order
        </button>
        <button
          type="button"
          className={screen === "quality-inspection" ? "tab active" : "tab"}
          onClick={() => setScreen("quality-inspection")}
        >
          Quality Inspection
        </button>
      </nav>

      <main className="content">
        <FormRenderer key={screen} formId={screen} tenant={tenant} />
      </main>
    </div>
  );
}
