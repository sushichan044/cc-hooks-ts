import * as v from "valibot";
import { describe, expect, it } from "vite-plus/test";

import { HookInputSchemas } from "./schemas.ts";

describe("Interrupt hook input", () => {
  const input = {
    cwd: "/project",
    hook_event_name: "Interrupt",
    session_id: "session",
    transcript_path: "/transcript",
    source: "user",
    reason: "stop",
  };

  it("accepts inputs with and without a delivery method", () => {
    expect(v.safeParse(HookInputSchemas.Interrupt, input).success).toBe(true);
    expect(v.safeParse(HookInputSchemas.Interrupt, { ...input, via: "client" }).success).toBe(true);
  });

  it("rejects missing or unsupported event fields", () => {
    expect(v.safeParse(HookInputSchemas.Interrupt, { ...input, source: undefined }).success).toBe(
      false,
    );
    expect(v.safeParse(HookInputSchemas.Interrupt, { ...input, reason: "unknown" }).success).toBe(
      false,
    );
    expect(v.safeParse(HookInputSchemas.Interrupt, { ...input, via: "remote" }).success).toBe(
      false,
    );
  });
});
