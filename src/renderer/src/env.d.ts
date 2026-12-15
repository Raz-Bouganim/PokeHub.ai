/// <reference types="vite/client" />

import type { PromptopolisBridge } from "../../shared/ipc.ts";

declare global {
  interface Window {
    promptopolis: PromptopolisBridge;
  }
}
