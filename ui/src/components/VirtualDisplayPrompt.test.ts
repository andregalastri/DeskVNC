import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VirtualDisplayPrompt } from "./VirtualDisplayPrompt";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let host: HTMLDivElement;
const choose = vi.fn();
const cancel = vi.fn();

beforeEach(() => {
  choose.mockClear();
  cancel.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(createElement(VirtualDisplayPrompt, { onChoose: choose, onCancel: cancel })));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("the virtual-display question", () => {
  it.each([
    ["Use virtual display", true],
    ["Connect normally", false],
  ] as const)("%s answers explicitly", (label, enabled) => {
    const button = [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === label)!;
    act(() => button.click());
    expect(choose).toHaveBeenCalledExactlyOnceWith(enabled);
    expect(cancel).not.toHaveBeenCalled();
  });

  it.each(["Escape", "close"])("%s cancels instead of choosing a display", (action) => {
    act(() => {
      if (action === "Escape") window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      else host.querySelector<HTMLButtonElement>('button[aria-label="Close dialog"]')!.click();
    });
    expect(cancel).toHaveBeenCalledOnce();
    expect(choose).not.toHaveBeenCalled();
  });
});
