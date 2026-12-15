/**
 * Preload: the only bridge between renderer and main. Exposes a typed, minimal
 * surface on `window.promptopolis` — no raw ipcRenderer, no Node in the renderer.
 */

import { contextBridge, ipcRenderer } from "electron";
import type { PromptopolisEvent } from "../core/events.ts";
import {
  IPC,
  type FollowUpRequest,
  type PermissionAnswer,
  type PermissionAskEnvelope,
  type PromptopolisBridge,
  type SpawnRequest,
} from "../shared/ipc.ts";

const bridge: PromptopolisBridge = {
  spawnAgent: (req: SpawnRequest) => ipcRenderer.invoke(IPC.spawnAgent, req),

  stopAgent: (agentId: string) => ipcRenderer.send(IPC.stopAgent, { agentId }),

  followUpAgent: (req: FollowUpRequest) => ipcRenderer.invoke(IPC.followUpAgent, req),

  worldSnapshot: () => ipcRenderer.invoke(IPC.worldSnapshot),

  onAgentEvent: (handler): (() => void) => {
    const listener = (_e: unknown, event: PromptopolisEvent): void => handler(event);
    ipcRenderer.on(IPC.agentEvent, listener);
    return () => ipcRenderer.off(IPC.agentEvent, listener);
  },

  onPermissionAsk: (handler): (() => void) => {
    const listener = (_e: unknown, envelope: PermissionAskEnvelope): void => {
      // Ack only after the handler takes it without throwing. A crashed React
      // tree (handler throws, or never registered) sends no ack, and main
      // fails the ask closed rather than leaving the agent blocked forever.
      handler(envelope);
      ipcRenderer.send(IPC.permissionAck, { id: envelope.id });
    };
    ipcRenderer.on(IPC.permissionAsk, listener);
    return () => ipcRenderer.off(IPC.permissionAsk, listener);
  },

  answerPermission: (answer: PermissionAnswer) => ipcRenderer.send(IPC.permissionAnswer, answer),
};

contextBridge.exposeInMainWorld("promptopolis", bridge);
