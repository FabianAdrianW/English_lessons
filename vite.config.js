import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Jeden samodzielny plik dist/index.html: można go otworzyć z dysku albo opublikować jako artefakt.
export default defineConfig({ plugins: [react(), tailwindcss(), viteSingleFile()] });
