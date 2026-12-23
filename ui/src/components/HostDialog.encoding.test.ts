import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { HostDialog, draftFromHost, type HostDraft } from "./HostDialog";
import { blankHostProfile, type HostProfile, type ProtocolKind } from "../lib/types";

vi.mock("../lib/tauri", async (orig) => ({
  ...(await orig<typeof import("../lib/tauri")>()),
  savedUserNames: vi.fn(async () => null),
  hasSavedPassword: vi.fn(async () => false),
}));
vi.mock("../lib/savedCredentials", async (orig) => ({
  ...(await orig<typeof import("../lib/savedCredentials")>()),
  listSavedCredentials: vi.fn(async () => []),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function draft(protocol: ProtocolKind = "vnc"): HostDraft {
  return draftFromHost({
    ...blankHostProfile(protocol),
    id: "host-1",
    friendlyName: "Notebook",
    address: "192.0.2.10",
  });
}

async function open(d: HostDraft, onSave = (_d: HostDraft): void => {}): Promise<void> {
  await act(async () => {
    root.render(createElement(HostDialog, { draft: d, groups: [], tags: [], onSave, onClose: () => {} }));
  });
}

describe("a host's VNC encoding", () => {
  it("offers every supported choice and saves Hextile from the visible dropdown", async () => {
    const saved: HostDraft[] = [];
    await open(draft(), (d) => { saved.push(d); });
    const select = host.querySelector<HTMLSelectElement>('select[aria-label="VNC encoding"]')!;
    expect(select).not.toBeNull();
    expect(select.value).toBe("auto");
    expect([...select.options].map((o) => o.value)).toEqual([
      "auto", "hextile", "zrle", "tight", "zlib", "rre", "raw",
    ]);
    act(() => {
      select.value = "hextile";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const save = [...host.querySelectorAll("button")].find((b) => b.textContent === "Save Changes")!;
    await act(async () => { save.click(); });
    expect(saved).toHaveLength(1);
    expect(saved[0].vncEncoding).toBe("hextile");
  });

  it("restores the saved encoding and treats old profiles as Auto", () => {
    const profile: HostProfile = { ...blankHostProfile(), vncEncoding: "zrle" };
    expect(draftFromHost(profile).vncEncoding).toBe("zrle");
    delete profile.vncEncoding;
    expect(draftFromHost(profile).vncEncoding).toBe("auto");
  });

  it.each(["rdp", "ssh"] as const)("does not offer an RFB codec for %s", async (protocol) => {
    await open(draft(protocol));
    expect(host.querySelector('select[aria-label="VNC encoding"]')).toBeNull();
  });
});

describe("UltraVNC virtual display", () => {
  const select = (): HTMLSelectElement | null =>
    host.querySelector('select[aria-label="Virtual display"]');

  it.each(["never", "ask", "always"] as const)("saves the %s choice from the visible dropdown", async (mode) => {
    const saved: HostDraft[] = [];
    await open(draft(), (d) => { saved.push(d); });
    expect(select()?.value).toBe("never");
    expect([...select()!.options].map((o) => o.textContent)).toEqual([
      "Never use", "Ask before connecting", "Always use",
    ]);
    act(() => {
      select()!.value = mode;
      select()!.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const save = [...host.querySelectorAll("button")].find((b) => b.textContent === "Save Changes")!;
    await act(async () => { save.click(); });
    expect(saved[0].vncVirtualDisplayMode).toBe(mode);
    expect(draftFromHost({ ...blankHostProfile(), vncVirtualDisplayMode: mode }).vncVirtualDisplayMode).toBe(mode);
  });

  it("preserves the old boolean setting and defaults other hosts to Never", () => {
    expect(draftFromHost({ ...blankHostProfile(), vncVirtualDisplay: true }).vncVirtualDisplayMode).toBe("always");
    expect(draftFromHost({ ...blankHostProfile(), vncVirtualDisplay: undefined }).vncVirtualDisplayMode).toBe("never");
    expect(draftFromHost({ ...blankHostProfile(), vncVirtualDisplay: true, vncVirtualDisplayMode: "never" }).vncVirtualDisplayMode).toBe("never");
  });

  it.each(["rdp", "ssh"] as const)("does not offer an UltraVNC screen for %s", async (protocol) => {
    await open(draft(protocol));
    expect(select()).toBeNull();
  });
});


describe("virtual display resolution", () => {
  const resolution = (): HTMLSelectElement => host.querySelector('select[aria-label="Virtual display resolution"]')!;
  const save = (): HTMLButtonElement => [...host.querySelectorAll("button")].find((b) => b.textContent === "Save Changes")!;

  it("defaults old and new hosts to the viewer monitor's resolution", async () => {
    await open(draft());
    expect(resolution().value).toBe("local");
    expect(host.querySelector('input[aria-label="Virtual display width"]')).toBeNull();
    expect(draftFromHost({ ...blankHostProfile(), vncVirtualDisplay: true }).vncVirtualDisplayResolution).toBe("local");
  });

  it("saves a custom 4K size from the form even on a smaller viewer monitor", async () => {
    Object.defineProperty(window.screen, "width", { configurable: true, value: 1366 });
    Object.defineProperty(window.screen, "height", { configurable: true, value: 768 });
    const saved: HostDraft[] = [];
    await open(draft(), (d) => { saved.push(d); });
    act(() => { resolution().value = "custom"; resolution().dispatchEvent(new Event("change", { bubbles: true })); });
    for (const [label, value] of [["width", "3840"], ["height", "2160"]]) {
      const input = host.querySelector<HTMLInputElement>(`input[aria-label="Virtual display ${label}"]`)!;
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    await act(async () => { save().click(); });
    expect(saved[0].vncVirtualDisplayResolution).toBe("custom");
    expect(saved[0].vncVirtualDisplayWidth).toBe("3840");
    expect(saved[0].vncVirtualDisplayHeight).toBe("2160");
  });

  it.each([["0", "1080"], ["1920.5", "1080"], ["20000", "10"], ["5120", "2880"], ["", "1080"]])("rejects invalid %s x %s", async (w, h) => {
    await open({ ...draft(), vncVirtualDisplayResolution: "custom", vncVirtualDisplayWidth: w, vncVirtualDisplayHeight: h });
    expect(save().disabled).toBe(true);
    expect(host.textContent).toContain("Enter whole-number dimensions");
  });

  it("restores custom dimensions and allows switching back to local", async () => {
    const saved: HostDraft[] = [];
    const d = draftFromHost({ ...blankHostProfile(), id: "h1", address: "192.0.2.10", vncVirtualDisplayWidth: 3840, vncVirtualDisplayHeight: 2160 });
    await open(d, (d) => { saved.push(d); });
    expect(resolution().value).toBe("custom");
    expect(host.querySelector<HTMLInputElement>('input[aria-label="Virtual display width"]')!.value).toBe("3840");
    act(() => { resolution().value = "local"; resolution().dispatchEvent(new Event("change", { bubbles: true })); });
    await act(async () => { save().click(); });
    expect(saved[0].vncVirtualDisplayResolution).toBe("local");
  });
});
