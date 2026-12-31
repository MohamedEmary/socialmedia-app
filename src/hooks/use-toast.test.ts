import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { reducer, toast, useToast } from "./use-toast";

describe("use-toast reducer", () => {
  it("adds a toast and enforces TOAST_LIMIT of 1", () => {
    const state1 = reducer(
      { toasts: [] },
      { type: "ADD_TOAST", toast: { id: "1", title: "First", open: true } }
    );
    expect(state1.toasts).toHaveLength(1);
    expect(state1.toasts[0].title).toBe("First");

    const state2 = reducer(state1, {
      type: "ADD_TOAST",
      toast: { id: "2", title: "Second", open: true },
    });
    expect(state2.toasts).toHaveLength(1);
    expect(state2.toasts[0].id).toBe("2");
  });

  it("updates a matching toast and ignores non-matching ids", () => {
    const initial = { toasts: [{ id: "1", title: "Old", open: true }] };
    const updated = reducer(initial, {
      type: "UPDATE_TOAST",
      toast: { id: "1", title: "New" },
    });
    expect(updated.toasts[0].title).toBe("New");

    const untouched = reducer(updated, {
      type: "UPDATE_TOAST",
      toast: { id: "99", title: "Ignored" },
    });
    expect(untouched.toasts[0].title).toBe("New");
  });

  it("dismisses a specific toast or all toasts and queues removal", () => {
    vi.useFakeTimers();
    const initial = {
      toasts: [
        { id: "10", title: "One", open: true },
        { id: "11", title: "Two", open: true },
      ],
    };

    const single = reducer(initial, { type: "DISMISS_TOAST", toastId: "10" });
    expect(single.toasts[0].open).toBe(false);
    expect(single.toasts[1].open).toBe(true);

    // Dismissing the same toast twice hits the existing timeout guard.
    reducer(single, { type: "DISMISS_TOAST", toastId: "10" });

    const all = reducer(initial, { type: "DISMISS_TOAST" });
    expect(all.toasts.every((t) => t.open === false)).toBe(true);

    vi.runAllTimers();
    vi.useRealTimers();
  });

  it("removes a specific toast or clears all toasts", () => {
    const initial = {
      toasts: [
        { id: "1", title: "One", open: true },
        { id: "2", title: "Two", open: true },
      ],
    };

    const filtered = reducer(initial, { type: "REMOVE_TOAST", toastId: "1" });
    expect(filtered.toasts).toHaveLength(1);
    expect(filtered.toasts[0].id).toBe("2");

    const cleared = reducer(initial, { type: "REMOVE_TOAST" });
    expect(cleared.toasts).toEqual([]);
  });
});

describe("toast and useToast", () => {
  afterEach(() => {
    const { result, unmount } = renderHook(() => useToast());
    act(() => {
      result.current.dismiss();
    });
    unmount();
    vi.useRealTimers();
  });

  it("adds, updates, dismisses, and handles onOpenChange(false)", () => {
    const { result } = renderHook(() => useToast());
    let handle!: ReturnType<typeof toast>;

    act(() => {
      handle = toast({ title: "Hello", description: "World" });
    });
    expect(result.current.toasts[0].title).toBe("Hello");
    expect(result.current.toasts[0].open).toBe(true);

    act(() => {
      handle.update({ id: handle.id, title: "Updated" });
    });
    expect(result.current.toasts[0].title).toBe("Updated");

    act(() => {
      result.current.toasts[0].onOpenChange?.(true);
    });
    expect(result.current.toasts[0].open).toBe(true);

    act(() => {
      result.current.toasts[0].onOpenChange?.(false);
    });
    expect(result.current.toasts[0].open).toBe(false);

    act(() => {
      handle.dismiss();
    });
    expect(result.current.toasts[0].open).toBe(false);
  });

  it("dismisses via useToast dismiss helper and unsubscribes on unmount", () => {
    const { result, unmount } = renderHook(() => useToast());
    let created!: ReturnType<typeof toast>;

    act(() => {
      created = toast({ title: "Notice" });
    });
    expect(result.current.toasts[0].id).toBe(created.id);

    act(() => {
      result.current.dismiss(created.id);
    });
    expect(result.current.toasts[0].open).toBe(false);

    unmount();
  });
});
