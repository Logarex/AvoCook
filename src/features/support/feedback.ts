import { APP_VERSION } from "../../version";

export const MAX_FEEDBACK_LENGTH = 1500;

export function feedbackUrl(destination: "email" | "github", topic: string, message: string, platform: string): string {
  const text = message.trim().slice(0, MAX_FEEDBACK_LENGTH);
  if (!text) throw new Error("Empty feedback");
  const title = `AvoCook - ${topic}`;
  const body = `${text}\n\nAvoCook ${APP_VERSION}\n${platform}`;
  const query = destination === "email"
    ? `subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
    : `title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  return destination === "email" ? `mailto:avocook@nephoos.com?${query}` : `https://github.com/Logarex/AvoCook/issues/new?${query}`;
}
