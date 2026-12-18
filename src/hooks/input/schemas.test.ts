import * as v from "valibot";
import { describe, expect, it } from "vite-plus/test";

import { HookInputSchemas } from "./schemas.ts";

describe("hook input schemas", () => {
  it("preserves and validates prompt attachments", () => {
    const input = {
      hook_event_name: "UserPromptSubmit",
      session_id: "session",
      transcript_path: "/transcript",
      cwd: "/workspace",
      prompt: "Describe these files",
      attachments: [
        { type: "image", media_type: "image/png", file_path: "/image.png" },
        { type: "document" },
      ],
    };

    expect(v.parse(HookInputSchemas.UserPromptSubmit, input)).toEqual(input);
    expect(
      v.safeParse(HookInputSchemas.UserPromptSubmit, { ...input, attachments: [{ type: "video" }] })
        .success,
    ).toBe(false);
  });

  it("preserves model and context window information", () => {
    const input = {
      hook_event_name: "SessionStart",
      session_id: "session",
      transcript_path: "/transcript",
      cwd: "/workspace",
      source: "startup",
      model: "model[1m]",
      context_window: { context_window_size: 1_000_000 },
    };

    expect(v.parse(HookInputSchemas.SessionStart, input)).toEqual(input);
    expect(
      v.safeParse(HookInputSchemas.SessionStart, {
        ...input,
        context_window: { context_window_size: "invalid" },
      }).success,
    ).toBe(false);
  });
});
