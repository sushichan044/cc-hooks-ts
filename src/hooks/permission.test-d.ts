import type { PermissionUpdate } from "@anthropic-ai/claude-agent-sdk";

import { describe, expectTypeOf, it } from "vite-plus/test";

import type { PermissionUpdate as OurPermissionUpdate } from "./permission.ts";

describe("PermissionUpdate", () => {
  it("matches upstream type", () => {
    expectTypeOf<OurPermissionUpdate>().toEqualTypeOf<PermissionUpdate>();
  });
});
