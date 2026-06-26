import React from "react";
import ReactDOM from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import FreelanceForge from "./FreelanceForge.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <FreelanceForge />
    <Analytics />
  </React.StrictMode>
);
