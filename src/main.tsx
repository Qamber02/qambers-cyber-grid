// Preload 3D models + Draco decoder before anything else
import '@/lib/model-preload';

import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
