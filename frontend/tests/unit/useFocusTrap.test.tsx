import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { useFocusTrap } from "@/lib/useFocusTrap";

function Modal({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); onClose(); };
  useFocusTrap(open, ref, close, first);
  return (
    <>
      <button onClick={() => setOpen(true)}>opener</button>
      <a href="#outside">outside link</a>
      {open && (
        <div ref={ref} role="dialog">
          <button ref={first}>first</button>
          <button>middle</button>
          <button>last</button>
        </div>
      )}
    </>
  );
}

describe("useFocusTrap (cart drawer and mobile menu)", () => {
  it("moves focus into the panel when it opens", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Modal />);
    await userEvent.click(screen.getByText("opener"));
    await vi.advanceTimersByTimeAsync(100);
    expect(screen.getByText("first")).toHaveFocus();
  });

  it("Tab on the last button wraps to the first, Shift+Tab on the first wraps to the last", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Modal />);
    await userEvent.click(screen.getByText("opener"));
    await vi.advanceTimersByTimeAsync(100);
    screen.getByText("last").focus();
    await userEvent.tab();
    expect(screen.getByText("first")).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByText("last")).toHaveFocus();
  });

  it("Esc closes and focus goes back to what opened it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onClose = vi.fn();
    render(<Modal onClose={onClose} />);
    const opener = screen.getByText("opener");
    await userEvent.click(opener);
    await vi.advanceTimersByTimeAsync(100);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("locks page scrolling while open and always gives it back", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    document.body.style.overflow = "auto";
    render(<Modal />);
    await userEvent.click(screen.getByText("opener"));
    expect(document.body.style.overflow).toBe("hidden");
    await userEvent.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("auto");
  });

  it("does nothing while closed (Esc is ignored)", async () => {
    const onClose = vi.fn();
    render(<Modal onClose={onClose} />);
    await userEvent.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
  });
});
