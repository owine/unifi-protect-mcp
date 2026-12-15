import { z } from "zod";
import {
  hardwareModelFields,
  idField,
  listResultSchema,
  nullableString,
  passthroughObject,
  unknownField,
} from "./common.js";

/**
 * Schemas below are verified against live UniFi Protect Integration API 7.3.47
 * responses (Melrose NVR Pro console, 2026-09-14) where instances exist —
 * re-verified live on 7.3.70 (2026-10-12) — and against the 7.3.70 published
 * docs otherwise (arm profiles, files — no instances on the console). The Integration API surface is much thinner than
 * the internal Protect app API — only observed/documented fields are typed;
 * `.loose()` still allows anything extra a firmware/hardware mix adds.
 */

// --- System ---

export const infoOutputSchema = {
  applicationVersion: nullableString("Current Protect application version"),
};

// GET /nvrs returns a SINGLE nvr object (not an array, despite the tool name).
const armModeSchema = passthroughObject({
  status: nullableString("disabled | arming | armed | ..."),
  armProfileId: nullableString("Active arm profile ID (present when arming/armed)"),
  armedAt: unknownField("Unix epoch ms when armed, or null (number|null)"),
  willBeArmedAt: unknownField("Scheduled arm time, or null (number|null)"),
  breachDetectedAt: unknownField("Unix epoch ms of last breach, or null"),
  breachEventCount: unknownField("Count of breach events (number)"),
  breachTriggerEventId: unknownField("Triggering event ID, or null (string|null)"),
  breachEventId: unknownField("Breach event ID, or null (string|null)"),
});

const doorbellSettingsSchema = passthroughObject({
  defaultMessageText: nullableString("Default doorbell LCD message"),
  defaultMessageResetTimeoutMs: unknownField("Reset timeout in ms (number)"),
  customMessages: unknownField("Configured custom LCD messages (array of strings)"),
  customImages: unknownField("Configured custom LCD images (array of objects: preview, sprite)"),
});

const nvrFeatureFlagsSchema = passthroughObject({
  useExternalAlarmManager: unknownField(
    "true when the global Alarm Manager owns arming: the external arm-profile tools apply and the local ones fail (boolean, added in 7.4.x, verified live 7.4.99)"
  ),
});

export const nvrSchema = passthroughObject({
  id: idField("NVR ID"),
  modelKey: nullableString('Always "nvr"'),
  name: nullableString("NVR name"),
  ...hardwareModelFields(),
  mac: nullableString("MAC address, added in 7.3.x"),
  featureFlags: nvrFeatureFlagsSchema.nullable().optional(),
  doorbellSettings: doorbellSettingsSchema.nullable().optional(),
  armMode: armModeSchema.nullable().optional(),
});

// Single object — use the shape directly, NOT a list wrapper.
export const nvrOutputSchema = { ...nvrSchema.shape };

// --- Users ---

export const userSchema = passthroughObject({
  id: idField("User ID"),
  modelKey: nullableString('Always "user"'),
  name: nullableString("Display name"),
  firstName: nullableString("First name"),
  lastName: nullableString("Last name"),
  email: nullableString("Email address"),
  ucoreUserId: nullableString("UniFi Core user UUID"),
});

export const userOutputSchema = { ...userSchema.shape };
export const userListOutputSchema = listResultSchema(userSchema);

export const ulpUserSchema = passthroughObject({
  id: idField("ULP user UUID"),
  modelKey: nullableString('Always "ulpUser"'),
  firstName: nullableString("First name"),
  lastName: nullableString("Last name"),
  fullName: nullableString("Full name"),
  email: nullableString(
    "Email address, added in 7.3.x. Empty string for service accounts " +
      "(verified live 7.4.99)"
  ),
  status: nullableString("Account status, e.g. ACTIVE"),
});

export const ulpUserOutputSchema = { ...ulpUserSchema.shape };
export const ulpUserListOutputSchema = listResultSchema(ulpUserSchema);

// --- Liveviews ---

const liveviewSlotSchema = passthroughObject({
  cameras: unknownField("Camera IDs shown in this slot (array of strings)"),
  cycleMode: nullableString('Slot cycle mode, e.g. "time"'),
  cycleInterval: unknownField("Cycle interval in seconds (number)"),
});

export const liveviewSchema = passthroughObject({
  id: idField("Liveview ID"),
  modelKey: nullableString('Always "liveview"'),
  name: nullableString("Liveview name"),
  isDefault: unknownField("Whether this is the default liveview (boolean)"),
  isGlobal: unknownField("Whether shared across all users (boolean)"),
  layout: unknownField("Grid layout / slot count (number)"),
  owner: nullableString("Owning user ID"),
  slots: z.array(liveviewSlotSchema).nullable().optional().describe("Camera slots"),
});

export const liveviewOutputSchema = { ...liveviewSchema.shape };
export const liveviewListOutputSchema = listResultSchema(liveviewSchema);

// --- Arm profiles ---
// Fields from the 7.3.70 docs (no instances on the console to verify live).
// Arm profiles carry no `modelKey`. Nested arrays stay unknownField.

export const armProfileSchema = passthroughObject({
  id: idField("Arm profile ID"),
  name: nullableString("Arm profile name"),
  automations: unknownField("Associated automation IDs (array of strings)"),
  creator: nullableString("ID of the user who created the profile"),
  schedules: unknownField("Arm schedules (array of objects)"),
  recordEverything: unknownField("Record everything while active (boolean)"),
  activationDelay: unknownField("Activation delay in ms: 0 | 60000 | 300000 | 600000 (number)"),
  createdAt: unknownField("Creation timestamp in epoch ms (number)"),
  updatedAt: unknownField("Last update timestamp in epoch ms (number)"),
});

export const armProfileListOutputSchema = listResultSchema(armProfileSchema);
export const armProfileOutputSchema = { ...armProfileSchema.shape };

// --- External arm profiles (global Alarm Manager) ---
// Fields from the 7.4.118 docs: the API passes the alarm manager's own
// snake_case records through. Live 7.4.118 records send ISO-8601 timestamp
// strings and omit unset fields (schedule, created_by, active_breach_id, …);
// the timestamps stay unknownField so an epoch number elsewhere cannot fail a
// call. modelKey appears on /subscribe/updates items.

export const externalArmProfileSchema = passthroughObject({
  id: idField("External arm profile ID"),
  modelKey: nullableString('"externalArmProfile" (on WebSocket update items)'),
  title: nullableString("Profile title"),
  alarm_ids: unknownField("Associated alarm IDs (array of strings)"),
  state: nullableString('Arm state, e.g. "disarmed" or "breached"'),
  state_set_at: unknownField("When the state was set (timestamp)"),
  state_promotion_due_at: unknownField("When a pending state change is due (timestamp)"),
  schedule: unknownField(
    "Weekly schedule (object keyed sun..sat; each day {type, entries: [{start: {hour, minute}, end: {hour, minute}}]})"
  ),
  activation_delay: unknownField("Activation delay in seconds (number)"),
  deactivation_delay: unknownField("Deactivation delay in seconds (number)"),
  has_pin: unknownField("Whether any PIN is set; the PINs themselves are not returned (boolean)"),
  arms_without_pin: unknownField(
    "PIN policy flag, by its name whether arming needs no PIN; the docs give no description (boolean, added in 7.4.118, verified live)"
  ),
  skips_pin_lockout: unknownField(
    "PIN policy flag, by its name whether the PIN-entry lockout is skipped; the docs give no description (boolean, added in 7.4.118, verified live)"
  ),
  active_breach_id: unknownField("ID of the current breach, if any (number)"),
  created_at: unknownField("Creation time (timestamp)"),
  updated_at: unknownField("Last update time (timestamp)"),
  created_by: nullableString("Creator"),
  updated_by: nullableString("Last editor"),
});

export const externalArmProfileListOutputSchema = listResultSchema(externalArmProfileSchema);
export const externalArmProfileOutputSchema = { ...externalArmProfileSchema.shape };

// --- Files ---
// Device asset files (only fileType=animations supported). The 7.3.70 docs show
// { name, type, originalName, path }; live 7.3.70 records (2026-10-12) also
// carry id (equal to name), size, createdAt, updatedAt and metadata. No modelKey.

export const fileSchema = passthroughObject({
  id: idField("File ID (same value as name)"),
  name: nullableString("Stored file name (server-generated)"),
  type: nullableString('Asset file type, e.g. "animations"'),
  originalName: nullableString(
    'Uploaded file name; Protect appends the stored extension, e.g. "welcome.gif.png"'
  ),
  path: nullableString("Server-side storage path"),
  size: unknownField("File size in bytes (number)"),
  createdAt: nullableString("Creation time (ISO 8601)"),
  updatedAt: nullableString("Last update time (ISO 8601)"),
  metadata: unknownField("Asset metadata (object, empty in observed records)"),
});

export const fileListOutputSchema = listResultSchema(fileSchema);
export const fileOutputSchema = { ...fileSchema.shape };

// --- Subscriptions ---

export const subscriptionOutputSchema = {
  messages: z
    .array(z.unknown())
    .optional()
    .describe("Captured WebSocket messages (add/update/remove or event envelopes)"),
  duration: unknownField("Seconds actually spent listening, to 0.1s (number); shorter than requested when the message cap or an error ends the listen early"),
  error: nullableString("Connection error, if any"),
  truncated: unknownField(
    "true when listening stopped early at the message cap (boolean, absent otherwise)"
  ),
};
