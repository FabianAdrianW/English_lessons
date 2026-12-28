import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { connectClaude } from "./lib/claude.js";
import "./index.css";

createRoot(document.getElementById("root")).render(<App />);
connectClaude();
