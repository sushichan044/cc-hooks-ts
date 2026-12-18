import * as v from "valibot";

import type { AutoComplete } from "../../utils/types.ts";
import type { ValibotSchemaLike } from "../../utils/valibot.ts";
import type { SupportedHookEvent } from "../event.ts";

import { mcpServerProvenanceSchema, permissionUpdateSchema } from "../permission.ts";

const baseHookInputSchema = v.object({
  agent_id: v.exactOptional(v.string()),
  agent_type: v.exactOptional(v.string()),
  context_window: v.exactOptional(v.object({ context_window_size: v.number() })),
  cwd: v.string(),
  effort: v.exactOptional(
    v.object({
      level: v.pipe(
        v.string(),
        v.guard((_s): _s is AutoComplete<"low" | "medium" | "high" | "xhigh" | "max"> => true),
      ),
    }),
  ),
  model: v.exactOptional(v.string()),
  permission_mode: v.exactOptional(v.string()),
  prompt_id: v.exactOptional(v.string()),
  session_id: v.string(),
  transcript_path: v.string(),
});

function buildHookInputSchema<TName extends string, TEntries extends v.ObjectEntries>(
  hook_event_name: TName,
  entries: TEntries,
) {
  return v.object({
    ...baseHookInputSchema.entries,
    hook_event_name: v.literal(hook_event_name),
    ...entries,
  });
}

function buildSubagentInputSchema<TName extends string, TEntries extends v.ObjectEntries>(
  hook_event_name: TName,
  entries: TEntries,
) {
  const base = buildHookInputSchema(hook_event_name, entries);

  return v.object({
    ...v.omit(base, ["agent_id", "agent_type"]).entries,
    // agent_id and agent_type are required for subagent hooks
    agent_id: v.string(),
    agent_type: v.string(),
  });
}

const backgroundTaskSummarySchema = v.object({
  agent_type: v.exactOptional(v.string()),
  command: v.exactOptional(v.string()),
  description: v.string(),
  id: v.string(),
  name: v.exactOptional(v.string()),
  server: v.exactOptional(v.string()),
  status: v.string(),
  tool: v.exactOptional(v.string()),
  type: v.string(),
});

const sessionCronSummarySchema = v.object({
  id: v.string(),
  prompt: v.string(),
  recurring: v.boolean(),
  schedule: v.string(),
});

/**
 * @package
 */
export const HookInputSchemas = {
  PreToolUse: buildHookInputSchema("PreToolUse", {
    tool_name: v.pipe(
      // parse as string, then type as AutoComplete<string>
      v.string(),
      v.guard((_s): _s is AutoComplete<string> => true),
    ),

    tool_input: v.unknown(),
    tool_use_id: v.string(),
    mcp_server: v.exactOptional(mcpServerProvenanceSchema),
  }),

  PostToolUse: buildHookInputSchema("PostToolUse", {
    tool_name: v.pipe(
      // parse as string, then type as AutoComplete<string>
      v.string(),
      v.guard((_s): _s is AutoComplete<string> => true),
    ),

    duration_ms: v.exactOptional(v.number()),
    tool_input: v.unknown(),
    tool_response: v.unknown(),
    tool_use_id: v.string(),
    mcp_server: v.exactOptional(mcpServerProvenanceSchema),
  }),

  PostToolUseFailure: buildHookInputSchema("PostToolUseFailure", {
    tool_name: v.pipe(
      // parse as string, then type as AutoComplete<string>
      v.string(),
      v.guard((_s): _s is AutoComplete<string> => true),
    ),

    duration_ms: v.exactOptional(v.number()),
    error: v.string(),
    is_interrupt: v.exactOptional(v.boolean()),
    tool_input: v.unknown(),
    tool_use_id: v.string(),
    mcp_server: v.exactOptional(mcpServerProvenanceSchema),
  }),

  PostToolBatch: buildHookInputSchema("PostToolBatch", {
    tool_calls: v.array(
      v.object({
        tool_input: v.unknown(),
        tool_name: v.pipe(
          // parse as string, then type as AutoComplete<string>
          v.string(),
          v.guard((_s): _s is AutoComplete<string> => true),
        ),
        tool_response: v.exactOptional(v.unknown()),
        tool_use_id: v.string(),
      }),
    ),
  }),

  Notification: buildHookInputSchema("Notification", {
    message: v.string(),
    notification_type: v.string(),
    title: v.exactOptional(v.string()),
  }),

  UserPromptSubmit: buildHookInputSchema("UserPromptSubmit", {
    attachments: v.exactOptional(
      v.array(
        v.object({
          type: v.picklist(["image", "document"]),
          media_type: v.exactOptional(v.string()),
          file_path: v.exactOptional(v.string()),
        }),
      ),
    ),
    prompt: v.string(),
    session_title: v.exactOptional(v.string()),
    source: v.exactOptional(
      v.picklist(["user", "sdk", "system", "loop_wakeup", "schedule_wakeup", "poll_event"]),
    ),
  }),

  UserPromptExpansion: buildHookInputSchema("UserPromptExpansion", {
    command_args: v.string(),
    command_name: v.string(),
    command_source: v.exactOptional(v.string()),
    expansion_type: v.picklist(["slash_command", "mcp_prompt"]),
    prompt: v.string(),
  }),

  Stop: buildHookInputSchema("Stop", {
    background_tasks: v.exactOptional(v.array(backgroundTaskSummarySchema)),
    last_assistant_message: v.exactOptional(v.string()),
    session_crons: v.exactOptional(v.array(sessionCronSummarySchema)),
    stop_hook_active: v.boolean(),
  }),

  StopFailure: buildHookInputSchema("StopFailure", {
    error: v.picklist([
      "authentication_failed",
      "oauth_org_not_allowed",
      "account_on_hold",
      "verification_required",
      "billing_error",
      "rate_limit",
      "overloaded",
      "invalid_request",
      "model_not_found",
      "server_error",
      "unknown",
      "max_output_tokens",
      "cloud_credential_error",
    ]),
    error_details: v.exactOptional(v.string()),
    last_assistant_message: v.exactOptional(v.string()),
  }),

  Interrupt: buildHookInputSchema("Interrupt", {
    source: v.picklist(["user", "session", "system"]),
    reason: v.picklist(["stop", "permission_denied", "rewind", "other"]),
    via: v.exactOptional(v.picklist(["terminal", "client"])),
  }),

  SubagentStart: buildSubagentInputSchema("SubagentStart", {}),

  SubagentStop: buildSubagentInputSchema("SubagentStop", {
    agent_transcript_path: v.string(),
    background_tasks: v.exactOptional(v.array(backgroundTaskSummarySchema)),
    last_assistant_message: v.exactOptional(v.string()),
    session_crons: v.exactOptional(v.array(sessionCronSummarySchema)),
    stop_hook_active: v.boolean(),
  }),

  PreCompact: buildHookInputSchema("PreCompact", {
    custom_instructions: v.nullable(v.string()),
    trigger: v.picklist(["manual", "auto"]),
  }),

  PostCompact: buildHookInputSchema("PostCompact", {
    compact_summary: v.string(),
    trigger: v.picklist(["manual", "auto"]),
  }),

  PreModelSwitch: buildHookInputSchema("PreModelSwitch", {
    from_model: v.string(),
    to_model: v.string(),
    requested_model: v.nullable(v.string()),
    source: v.picklist(["command", "picker", "sdk"]),
    context_tokens: v.number(),
    prompt_cache_warm: v.boolean(),
    cache_ttl: v.picklist(["5m", "1h"]),
    estimated_cache_write_usd: v.number(),
    pricing: v.picklist(["configured", "catalog", "default"]),
  }),

  PostModelSwitch: buildHookInputSchema("PostModelSwitch", {
    from_model: v.string(),
    to_model: v.string(),
    requested_model: v.nullable(v.string()),
    source: v.picklist(["command", "picker", "sdk", "auto", "resume"]),
    context_tokens: v.number(),
    prompt_cache_warm: v.boolean(),
    cache_ttl: v.picklist(["5m", "1h"]),
    estimated_cache_write_usd: v.number(),
    pricing: v.picklist(["configured", "catalog", "default"]),
  }),

  SessionStart: buildHookInputSchema("SessionStart", {
    agent_type: v.exactOptional(v.string()),
    context_tokens: v.exactOptional(v.number()),
    estimated_cache_write_usd: v.exactOptional(v.number()),
    model: v.exactOptional(v.string()),
    prompt_cache_likely_expired: v.exactOptional(v.boolean()),
    seconds_since_last_response: v.exactOptional(v.number()),
    session_title: v.exactOptional(v.string()),
    source: v.picklist(["startup", "resume", "clear", "compact", "fork"]),
  }),

  SessionEnd: buildHookInputSchema("SessionEnd", {
    reason: v.picklist(["clear", "resume", "logout", "prompt_input_exit", "other"]),
  }),

  PermissionRequest: buildHookInputSchema("PermissionRequest", {
    permission_suggestions: v.exactOptional(v.array(permissionUpdateSchema)),
    tool_input: v.unknown(),
    tool_name: v.string(),
    mcp_server: v.exactOptional(mcpServerProvenanceSchema),
  }),

  PermissionDenied: buildHookInputSchema("PermissionDenied", {
    reason: v.string(),
    tool_input: v.unknown(),
    tool_name: v.string(),
    tool_use_id: v.string(),
    mcp_server: v.exactOptional(mcpServerProvenanceSchema),
  }),

  Setup: buildHookInputSchema("Setup", {
    trigger: v.picklist(["init", "maintenance"]),
  }),

  TeammateIdle: buildHookInputSchema("TeammateIdle", {
    team_name: v.string(),
    teammate_name: v.string(),
  }),

  TaskCreated: buildHookInputSchema("TaskCreated", {
    task_description: v.exactOptional(v.string()),
    task_id: v.string(),
    task_subject: v.string(),
    team_name: v.exactOptional(v.string()),
    teammate_name: v.exactOptional(v.string()),
  }),

  TaskCompleted: buildHookInputSchema("TaskCompleted", {
    task_description: v.exactOptional(v.string()),
    task_id: v.string(),
    task_subject: v.string(),
    team_name: v.exactOptional(v.string()),
    teammate_name: v.exactOptional(v.string()),
  }),

  ConfigChange: buildHookInputSchema("ConfigChange", {
    file_path: v.exactOptional(v.string()),
    source: v.picklist([
      "local_settings",
      "policy_settings",
      "project_settings",
      "skills",
      "user_settings",
    ]),
  }),

  WorktreeCreate: buildHookInputSchema("WorktreeCreate", {
    name: v.string(),
  }),

  WorktreeRemove: buildHookInputSchema("WorktreeRemove", {
    worktree_path: v.string(),
  }),

  Elicitation: buildHookInputSchema("Elicitation", {
    elicitation_id: v.exactOptional(v.string()),
    mcp_server_name: v.string(),
    message: v.string(),
    mode: v.exactOptional(v.picklist(["form", "url"])),
    requested_schema: v.exactOptional(v.record(v.string(), v.unknown())),
    url: v.exactOptional(v.string()),
  }),

  ElicitationResult: buildHookInputSchema("ElicitationResult", {
    action: v.picklist(["accept", "decline", "cancel"]),
    content: v.exactOptional(v.record(v.string(), v.unknown())),
    elicitation_id: v.exactOptional(v.string()),
    mcp_server_name: v.string(),
    mode: v.exactOptional(v.picklist(["form", "url"])),
  }),

  InstructionsLoaded: buildHookInputSchema("InstructionsLoaded", {
    file_path: v.string(),
    globs: v.exactOptional(v.array(v.string())),
    load_reason: v.picklist([
      "session_start",
      "nested_traversal",
      "path_glob_match",
      "include",
      "compact",
    ]),
    memory_type: v.picklist(["User", "Project", "Local", "Managed"]),
    parent_file_path: v.exactOptional(v.string()),
    trigger_file_path: v.exactOptional(v.string()),
  }),

  CwdChanged: buildHookInputSchema("CwdChanged", {
    new_cwd: v.string(),
    old_cwd: v.string(),
  }),

  FileChanged: buildHookInputSchema("FileChanged", {
    event: v.picklist(["change", "add", "unlink"]),
    file_path: v.string(),
  }),

  DirectoryAdded: buildHookInputSchema("DirectoryAdded", {
    directory: v.string(),
    source: v.picklist(["slash_command", "register_repo_root"]),
  }),

  MessageDisplay: buildHookInputSchema("MessageDisplay", {
    delta: v.string(),
    final: v.boolean(),
    index: v.number(),
    message_id: v.string(),
    turn_id: v.string(),
  }),

  PreSkillShellCommand: buildHookInputSchema("PreSkillShellCommand", {
    tool_name: v.string(),
    tool_input: v.object({ command: v.string() }),
    tool_use_id: v.string(),
    command_name: v.string(),
    command_source: v.exactOptional(v.string()),
    invoked_by: v.picklist(["user", "claude", "other"]),
  }),
} as const satisfies Record<SupportedHookEvent, ValibotSchemaLike>;
