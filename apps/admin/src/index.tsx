import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App.tsx";
import { AppProviders } from "./providers/AppProviders";
import "@rainbow-me/rainbowkit/styles.css";
import "cycle-unit/styles/tailwind.css";
import "./style.css";

createRoot(document.querySelector("#app")!).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
);
