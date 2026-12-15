import {
  hardwareModelFields,
  idField,
  listResultSchema,
  nullableString,
  passthroughObject,
  unknownField,
} from "./common.js";

/**
 * Device schemas for the config-driven Protect device types.
 *
 * Field sets are derived from the UniFi Protect Integration API 7.3.70 docs
 * (per-type response samples). Chimes were additionally verified against live
 * console responses (7.3.47 on 2026-09-14, 7.3.70 on 2026-10-12); the rest
 * have no instances on the available console, so their TOP-LEVEL fields are
 * typed from the published docs while every nested object/array is left as `unknownField()` (z.unknown()) — naming
 * the field for the LLM without risking SDK output-validation failures on a
 * shape we have not observed live. `.loose()` lets any extra field flow.
 *
 * Convention (see schemas/common.ts): only `id` is strictly typed; strings use
 * `nullableString()` (API returns explicit null for absent strings); booleans,
 * numbers, and unverified nested structures use `unknownField()`.
 */

/** Identity fields common to every Protect device resource. */
const deviceIdentity = () => ({
  id: idField("Device ID"),
  modelKey: nullableString("Resource kind"),
  name: nullableString("Device name"),
  mac: nullableString("MAC address"),
  state: nullableString("CONNECTED | DISCONNECTED | ..."),
  ...hardwareModelFields(),
});

export const lightSchema = passthroughObject({
  ...deviceIdentity(),
  lightModeSettings: unknownField("Activation settings (object: mode, enableAt)"),
  lightDeviceSettings: unknownField(
    "Hardware settings (object: isIndicatorEnabled, pirDuration, pirSensitivity, ledLevel)"
  ),
  isDark: unknownField("Whether it is currently dark out (boolean)"),
  isLightOn: unknownField("Whether the light is currently on (boolean)"),
  isLightForceEnabled: unknownField("Main LED force-enabled (boolean)"),
  lastMotion: unknownField("Last motion timestamp in epoch ms (number)"),
  isPirMotionDetected: unknownField("PIR motion currently detected (boolean)"),
  camera: nullableString("Paired camera ID"),
});

export const sensorSchema = passthroughObject({
  ...deviceIdentity(),
  mountType: nullableString('Mount type, e.g. "door", "leak", "garage"'),
  featureFlags: unknownField(
    "Sensor capability flags, added in 7.3.x (object: temperature, humidity, " +
      "light, motion, waterLeak, open, tamper, smoke — each { channelCount })"
  ),
  batteryStatus: unknownField("Battery status (object: percentage, isLow)"),
  stats: unknownField(
    "Environmental stats (object: light, humidity, temperature — each { value, status })"
  ),
  lightSettings: unknownField(
    "Light threshold settings (object: isEnabled, margin, lowThreshold, highThreshold)"
  ),
  humiditySettings: unknownField(
    "Humidity threshold settings (object: isEnabled, margin, lowThreshold, highThreshold)"
  ),
  temperatureSettings: unknownField(
    "Temperature threshold settings (object: isEnabled, margin, lowThreshold, highThreshold)"
  ),
  isOpened: unknownField("Open/close contact state (boolean)"),
  openStatusChangedAt: unknownField("Open-status change timestamp in epoch ms (number)"),
  isMotionDetected: unknownField("Motion currently detected (boolean)"),
  motionDetectedAt: unknownField("Last motion timestamp in epoch ms (number)"),
  motionSettings: unknownField(
    "Motion detection settings (object: isEnabled, sensitivity, sensitivityWhenArmed)"
  ),
  glassBreakSettings: unknownField(
    "Glass-break detection settings (object: isEnabled, sensitivity, sensitivityWhenArmed)"
  ),
  scheduleMode: nullableString('Schedule mode: "always" | "when_armed"'),
  armProfileIds: unknownField("Arm profile IDs this sensor belongs to (array of strings)"),
  hasCustomSensitivityWhenArmed: unknownField("Custom armed sensitivity enabled (boolean)"),
  alarmTriggeredAt: unknownField("Last alarm timestamp in epoch ms (number)"),
  alarmSettings: unknownField("Alarm settings (object: isEnabled)"),
  leakDetectedAt: unknownField("Last leak timestamp in epoch ms (number)"),
  externalLeakDetectedAt: unknownField("Last external-leak timestamp in epoch ms (number)"),
  leakSettings: unknownField(
    "Leak detection settings, read-only (object: isInternalEnabled, isExternalEnabled)"
  ),
  tamperingDetectedAt: unknownField("Last tampering timestamp in epoch ms (number)"),
  isMountedIncorrectly: unknownField("Whether the sensor reports it is mounted incorrectly (boolean, added in 7.4.x)"),
  wirelessConnectionState: unknownField(
    "Wireless link state (object: signalState { signalQuality, signalStrength }, " +
      "batteryStatus { percentage, isLow }, bridge)"
  ),
});

// Verified live (7.1.83, re-verified 7.3.70): chimes return cameraIds[] and
// ringSettings[] whose items are { cameraId, volume, ringtoneId, repeatTimes }.
export const chimeSchema = passthroughObject({
  ...deviceIdentity(),
  cameraIds: unknownField("Paired camera IDs (array of strings)"),
  ringSettings: unknownField(
    "Per-camera ring config (array of objects: cameraId, volume, ringtoneId, repeatTimes)"
  ),
});

export const viewerSchema = passthroughObject({
  ...deviceIdentity(),
  liveview: nullableString("Assigned live view ID, or null"),
  streamLimit: unknownField("Max concurrent streams (number)"),
});

export const sirenSchema = passthroughObject({
  ...deviceIdentity(),
  volume: unknownField("Siren volume (number)"),
  ledSettings: unknownField("LED settings (object: isEnabled)"),
  sirenStatus: unknownField("Current siren status (object: isActive, activatedAt, duration)"),
  connectionType: nullableString('Connection type, e.g. "lora"'),
  wirelessConnectionState: unknownField(
    "Wireless link state (object: signalState { signalQuality, signalStrength }, " +
      "batteryStatus { percentage, isLow }, bridge)"
  ),
});

export const fobSchema = passthroughObject({
  ...deviceIdentity(),
  awayState: nullableString('Away state, e.g. "ONLINE"'),
  buttonLabels: nullableString('Button label preset, e.g. "securityActions"'),
  featureFlags: unknownField(
    "Feature flags (object: buttons[], hasKeypad — hasKeypad added in 7.3.x)"
  ),
  armControlSettings: unknownField(
    "Arm-control config, added in 7.3.x (object: enabled, armProfileId, nightProfileId)"
  ),
  keypadSettings: unknownField(
    "Keypad config, added in 7.3.x (object: beepEnabled, beepVolume; 7.4.118 adds " +
      "armIndicatorEnabled, armIndicatorInterval, armIndicatorBrightness, nightIndicatorEnabled, " +
      "nightIndicatorInterval, nightIndicatorBrightness). The backlightEnabled/backlightBrightness " +
      "fields were dropped in 7.3.70."
  ),
  wirelessConnectionState: unknownField(
    "Wireless link state (object: signalState { signalQuality, signalStrength }, " +
      "batteryStatus { percentage, isLow }, bridge)"
  ),
});

export const relaySchema = passthroughObject({
  ...deviceIdentity(),
  ledSettings: unknownField("LED settings (object: isEnabled)"),
  outputs: unknownField(
    "Output channels (array of objects: id, name, type, delay, pulseDuration, " +
      "state, rebootState). `id` is the outputId for protect_activate_relay_output"
  ),
  inputs: unknownField(
    "Input channels (array of objects: id, name, state, actionTrigger, " +
      "actionType, actionOutputId)"
  ),
  wirelessConnectionState: unknownField(
    "Wireless link state (object: signalState { signalQuality, signalStrength }, " +
      "batteryStatus { percentage, isLow }, bridge)"
  ),
});

export const speakerSchema = passthroughObject({
  ...deviceIdentity(),
  volume: unknownField("Speaker volume (number)"),
  micVolume: unknownField("Microphone volume (number)"),
  isMicEnabled: unknownField("Microphone enabled (boolean)"),
  speakerState: unknownField("Speaker state (object: status, mode)"),
  featureFlags: unknownField("Feature flags (object: hasMic)"),
});

export const bridgeSchema = passthroughObject({
  ...deviceIdentity(),
  platform: nullableString('Hardware platform, e.g. "mt7621"'),
  clients: unknownField("Connected client MACs (array of strings)"),
  maxClients: unknownField("Max client capacity (number)"),
});

// Link stations and alarm hubs share one shape (both report modelKey
// "linkstation"); /alarm-hubs is the same resource filtered to alarm hubs.
const linkStationLikeSchema = () =>
  passthroughObject({
    ...deviceIdentity(),
    isAlarmHub: unknownField("Whether this device is an alarm hub (boolean)"),
    ledSettings: unknownField("LED settings (object: isEnabled)"),
    lastEvent: unknownField("Last event timestamp in epoch ms (number)"),
    alarmHub: unknownField(
      "Alarm hub status (object: armed, battery, buckboost, connector, cover, " +
        'deviceTamperStatus (e.g. "tampered", added in 7.3.x), ' +
        "currentMeterChannelStatus, currentMeterStatus, inputPower, poeout, " +
        "powerMeter, output and input (maps keyed by channel), " +
        "inputTerminalStatus, outputTerminalStatus, emergencyTerminalStatus, " +
        "auxiliaryPowerTerminalStatus)"
    ),
    threadState: unknownField(
      "Thread radio state, added in 7.3.x (object: network — status, role, " +
        "networkName, channel, panId, extendedPanId, joinedDeviceCount, " +
        "errorReason, lastUpdatedAt)"
    ),
  });

export const linkStationSchema = linkStationLikeSchema();
export const alarmHubSchema = linkStationLikeSchema();

export const DEVICE_SCHEMAS = {
  light: lightSchema,
  sensor: sensorSchema,
  chime: chimeSchema,
  viewer: viewerSchema,
  siren: sirenSchema,
  fob: fobSchema,
  relay: relaySchema,
  speaker: speakerSchema,
  bridge: bridgeSchema,
  link_station: linkStationSchema,
  alarm_hub: alarmHubSchema,
} as const;

export function itemOutputShape(key: keyof typeof DEVICE_SCHEMAS) {
  return { ...DEVICE_SCHEMAS[key].shape };
}

export function listOutputShape(key: keyof typeof DEVICE_SCHEMAS) {
  return listResultSchema(DEVICE_SCHEMAS[key]);
}
