// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import App from "../src/App";
import { examples } from "../src/lib/examples";
import { copyText } from "../src/lib/clipboard";

const button = (name: string) =>
  screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const change = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name, { exact: true }), {
    target: { value },
  });
function review(n = 0) {
  render(<App />);
  change("Load example", String(n));
  click("Review request");
}
beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  HTMLElement.prototype.scrollIntoView = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("workspace interactions", () => {
  it("reviews seamlessly without exposing AI controls and falls back cleanly on failure", async () => {
    const text = "Release follows the signed proof.";
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json({ enabled: true }))
      .mockResolvedValueOnce(
        Response.json({
          findings: [
            { category: "done", status: "Confirmed", quote: text, value: text },
            { category: "budget", status: "Confirmed", quote: "invented", value: "invented" },
          ],
        }),
      );
    render(<App />);
    expect(screen.queryByText(/optional ai/i)).toBeNull();
    await screen.findByRole("button", { name: "Review on device" });
    expect(screen.queryByLabelText(/access code/i)).toBeNull();

    change("Paste the client's project request", text);
    click("Review request");

    const brief = await screen.findByLabelText("Editable brief");
    expect((brief as HTMLTextAreaElement).value).toContain(
      'Definition of done: ' + text + ' [Source: "' + text + '"]',
    );
    expect((brief as HTMLTextAreaElement).value).not.toContain("invented");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("falls back silently to local review if the backend review endpoint fails", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json({ enabled: true }))
      .mockResolvedValueOnce(new Response("error", { status: 502 }));
    render(<App />);
    change("Paste the client's project request", "Build a modern website quickly.");
    await screen.findByRole("button", {name:"Review on device"});
    click("Review request");
    const brief = await screen.findByLabelText("Editable brief");
    expect((brief as HTMLTextAreaElement).value).toContain(
      'Project type: website [Source: "Build a modern website"]',
    );
    expect(screen.queryByText(/\bunavailable\b|\bfailed\b|\bgroq\b|\bai\b/i)).toBeNull();
  });
  it("keeps client text local when review on device is selected", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({enabled:true}));
    render(<App/>);
    await screen.findByRole("button",{name:"Review on device"});
    change("Load example","2");
    click("Review on device");
    expect(screen.getByLabelText("Editable brief")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]?.body).toBeUndefined();
  });
  it("handles empty input and provides all six selectable examples and a length limit", () => {
    render(<App />);
    change("Paste the client's project request", "  ");
    click("Review request");
    expect(
      screen.getByText("Paste a project request to get started"),
    ).toBeTruthy();
    for (let n = 0; n < 6; n++) {
      change("Load example", String(n));
      expect(
        (
          screen.getByLabelText(
            "Paste the client's project request",
          ) as HTMLTextAreaElement
        ).value,
      ).toBe(examples[n][1]);
    }
    expect(
      screen
        .getByLabelText("Paste the client's project request")
        .getAttribute("maxlength"),
    ).toBe("10000");
    click("Clear");
    expect(screen.getByText("0 / 10,000")).toBeTruthy();
  });
  it("filters findings and links a verified quote in both directions", async () => {
    review();
    click("Unclear");
    const panel = document.getElementById("review")!;
    expect(panel.querySelectorAll(".finding")).toHaveLength(2);
    fireEvent.click(within(panel).getByRole("button", { name: "“modern”" }));
    const mark = await waitFor(() => {
      const node = document.querySelector("mark.selected button");
      expect(node).toBeTruthy();
      return node!;
    });
    expect(mark.textContent).toBe("modern");
    fireEvent.click(mark);
    expect(button("All").getAttribute("aria-pressed")).toBe("true");
  });
  it("edits and resets brief, checklist, and client message independently", async () => {
    review();
    change("Editable brief", "Edited scope");
    click("Add deliverable");
    const rows = screen.getAllByLabelText("Checklist item");
    fireEvent.change(rows.find((r) => (r as HTMLInputElement).value === "")!, {
      target: { value: "Artwork" },
    });
    fireEvent.click(screen.getByLabelText("Complete Artwork"));
    click("Copy checklist");
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining("- [x] Artwork"),
    );
    click("Delete Artwork");
    expect(screen.getAllByLabelText(/^Question \d+$/)).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: /Show all questions/ }));
    expect(screen.getAllByLabelText(/^Question \d+$/).length).toBeGreaterThan(
      8,
    );
    change("Greeting", "Hello team!");
    change("Closing", "Many thanks.");
    change("Question 1", "Which day?");
    change("Priority for question 1", "Low");
    click("Add question");
    expect(
      screen
        .getAllByLabelText(/^Question \d+$/)
        .some((el) => (el as HTMLTextAreaElement).value === ""),
    ).toBe(true);
    click("Delete question 1");
    click("Copy everything");
    const copied = vi.mocked(navigator.clipboard.writeText).mock.lastCall![0];
    for (const part of [
      "Edited scope",
      "Deliverables checklist",
      "Hello team!",
      "Which day?",
      "Many thanks.",
    ])
      expect(copied).toContain(part);
    await waitFor(() =>
      expect(screen.getAllByText("Copied!").length).toBeGreaterThan(0),
    );
    for (const reset of screen.getAllByRole("button", { name: "Reset edits" }))
      fireEvent.click(reset);
    expect(
      (screen.getByLabelText("Editable brief") as HTMLTextAreaElement).value,
    ).toContain("PROJECT BRIEF");
    expect(
      (screen.getByLabelText("Greeting") as HTMLInputElement).value,
    ).not.toBe("Hello team!");
  }, 15000);
  it("supports checklist quotes, priority groups, client answers, ask client jump, and undo", () => {
    review(0);
    expect(screen.getByText(/0 deliverables done · 13 open items/i)).toBeTruthy();
    expect(document.querySelector(".check-quote")?.textContent).toBe(
      "“Build a modern website”",
    );
    expect(document.querySelector(".check-unclear")?.textContent).toContain(
      "modern",
    );

    const lowToggle = screen.getByRole("button", { name: /Low priority/i });
    expect(lowToggle.getAttribute("aria-expanded")).toBe("false");
    expect(
      Array.from(document.querySelectorAll(".check-label")).some(
        (el) => el.textContent === "Goal / purpose",
      ),
    ).toBe(false);
    fireEvent.click(lowToggle);
    expect(lowToggle.getAttribute("aria-expanded")).toBe("true");
    expect(
      Array.from(document.querySelectorAll(".check-label")).some(
        (el) => el.textContent === "Goal / purpose",
      ),
    ).toBe(true);

    fireEvent.click(screen.getByLabelText("Client answered Budget"));
    const answerInput = screen.getByLabelText("What did the client say?");
    fireEvent.change(answerInput, { target: { value: "$3,000 max" } });
    expect(screen.getByText(/Confirmed by client:/)).toBeTruthy();
    expect(screen.getByText("$3,000 max")).toBeTruthy();
    expect(screen.getByText(/0 deliverables done · 12 open items/i)).toBeTruthy();

    click("Copy checklist");
    const copied = vi.mocked(navigator.clipboard.writeText).mock.lastCall![0];
    expect(copied).toContain("- [x] Budget: Confirmed by client: $3,000 max");
    expect(copied).toContain("- [ ] Website [Build a modern website]");

    const askButtons = screen.getAllByRole("button", { name: /Ask client/i });
    fireEvent.click(askButtons[0]);
    expect(document.querySelector(".question.selected")).toBeTruthy();

    click("Add open item");
    expect(screen.getByText("Added by you")).toBeTruthy();

    click("Delete Website");
    expect(screen.getByText(/Removed “Website”/)).toBeTruthy();
    expect(document.querySelector(".check-quote")).toBeNull();
    click("Undo");
    expect(document.querySelector(".check-quote")?.textContent).toBe(
      "“Build a modern website”",
    );
  });
  it("protects manual edits during regeneration and allows a fresh start", () => {
    review();
    change("Editable brief", "Manual draft");
    click("Edit request");
    change("Load example", "5");
    click("Review request");
    expect(screen.getByRole("dialog")).toBeTruthy();
    click("Keep edits");
    click("Back to review");
    expect(
      (screen.getByLabelText("Editable brief") as HTMLTextAreaElement).value,
    ).toBe("Manual draft");
    click("Edit request");
    change("Load example", "5");
    click("Review request");
    click("Discard edits");
    expect(
      (screen.getByLabelText("Editable brief") as HTMLTextAreaElement).value,
    ).toContain("Three concepts");
    click("Start over");
    expect(
      (
        screen.getByLabelText(
          "Paste the client's project request",
        ) as HTMLTextAreaElement
      ).value,
    ).toBe("");
  });
  it("falls back to a temporary text selection and reports failures", async () => {
    vi.mocked(navigator.clipboard.writeText).mockRejectedValue(
      new Error("denied"),
    );
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false),
    });
    expect(await copyText("example")).toBe(true);
    expect(await copyText("example")).toBe(false);
    expect(document.querySelector("textarea")).toBeNull();
  });
});
