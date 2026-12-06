import { expect, it } from "vitest";
import { feedbackUrl, MAX_FEEDBACK_LENGTH } from "../features/support/feedback";

it("keeps user-written feedback inside a fixed support destination", () => {
  const message = "Le bouton est trop petit &title=other #fragment\nMerci !";
  const url = new URL(feedbackUrl("github", "Design", message, "ios 26"));
  expect(url.origin + url.pathname).toBe("https://github.com/Logarex/AvoCook/issues/new");
  expect(url.searchParams.get("title")).toBe("AvoCook - Design");
  expect(url.searchParams.get("body")).toContain(message);
  expect(url.hash).toBe("");
  expect(feedbackUrl("email", "Design", message, "ios 26")).toMatch(/^mailto:avocook@nephoos.com\?/);
});
it("rejects empty feedback and caps the message", () => {
  expect(() => feedbackUrl("email", "Design", "  ", "ios")).toThrow("Empty feedback");
  const body = new URL(feedbackUrl("github", "Design", "x".repeat(5000), "ios")).searchParams.get("body")!;
  expect(body.split("\n")[0]).toHaveLength(MAX_FEEDBACK_LENGTH);
});
