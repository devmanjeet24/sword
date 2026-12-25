import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ContactForm from "@/components/site/ContactForm";
import { makeSite, renderWithProviders } from "./helpers";

const fill = async () => {
  await userEvent.type(screen.getByLabelText("Name"), "Ravi");
  await userEvent.type(screen.getByLabelText("Phone"), "9876500000");
  await userEvent.type(screen.getByLabelText("Message"), "I want a custom katana");
};

describe("ContactForm", () => {
  it("with WhatsApp: opens WhatsApp with name, phone and message", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    renderWithProviders(<ContactForm />, { site: makeSite({ contact: { whatsapp: "919876543210" } }) });
    await fill();
    await userEvent.click(screen.getByRole("button", { name: "Send on WhatsApp" }));
    const url = (open.mock.calls[0] as [string])[0];
    expect(url.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    const text = new URL(url).searchParams.get("text")!;
    expect(text).toContain("Ravi");
    expect(text).toContain("9876500000");
    expect(text).toContain("I want a custom katana");
    expect(screen.getByText(/WhatsApp is opening/)).toBeInTheDocument();
  });

  it("does not send an empty form", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    renderWithProviders(<ContactForm />, { site: makeSite({ contact: { whatsapp: "919876543210" } }) });
    await userEvent.click(screen.getByRole("button", { name: "Send on WhatsApp" }));
    expect(open).not.toHaveBeenCalled();
  });

  it("without WhatsApp but with an email: the button sends by email", () => {
    renderWithProviders(<ContactForm />, { site: makeSite({ contact: { email: "shop@example.com" } }) });
    expect(screen.getByRole("button", { name: "Send by email" })).toBeInTheDocument();
  });

  it("nothing to send to: the form is not shown at all", () => {
    const { container } = renderWithProviders(<ContactForm />, { site: makeSite() });
    expect(container).toBeEmptyDOMElement();
  });
});
