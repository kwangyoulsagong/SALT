import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { CollectMonitorPage } from "@/pages/collect-monitor";

import "./global.css";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <CollectMonitorPage />
    </StrictMode>,
  );
}
