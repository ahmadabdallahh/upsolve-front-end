import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import { useValidationMessage } from "./use-validation-message";

function Probe({ messages }: { messages: string[] }) {
  const translate = useValidationMessage();
  return (
    <ul>
      {messages.map((message) => (
        <li key={message}>{translate(message)}</li>
      ))}
    </ul>
  );
}

describe("useValidationMessage Arabic", () => {
  afterEach(cleanup);

  it("translates profile link limits, avatar errors, URL fallback, and model prefixes", () => {
    const input = [
      "Use at most 300 characters.",
      "Choose a JPEG, PNG, or WebP image.",
      "Image must be 2 MB or smaller.",
      "Link must be an http(s) URL.",
      "Invalid URL",
      "Missing model id in line: m1",
    ];
    render(
      <NextIntlClientProvider locale="ar" messages={ar} timeZone="UTC">
        <Probe messages={input} />
      </NextIntlClientProvider>,
    );

    for (const expected of [
      ar.Validation.max300,
      ar.Validation.avatarFileType,
      ar.Validation.avatarFileSize,
      ar.Validation.missingModelId.replace("{line}", "m1"),
    ]) {
      expect(screen.getByText(expected)).toBeInTheDocument();
    }
    expect(screen.getAllByText(ar.Validation.httpUrl)).toHaveLength(2);
    expect(screen.queryByText("Use at most 300 characters.")).not.toBeInTheDocument();
  });
});
