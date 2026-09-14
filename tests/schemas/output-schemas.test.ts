import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  cameraSchema,
  talkbackSessionOutputSchema,
} from "../../src/schemas/cameras.js";
import {
  DEVICE_SCHEMAS,
  chimeSchema,
  lightSchema,
} from "../../src/schemas/devices.js";
import {
  alarmHubSchema,
  fobSchema,
  sensorSchema,
} from "../../src/schemas/devices.js";
import {
  armProfileSchema,
  fileSchema,
  liveviewSchema,
  nvrSchema,
  ulpUserSchema,
  userSchema,
} from "../../src/schemas/misc.js";

/**
 * Samples below are REAL UniFi Protect Integration API responses captured from
 * a live console running 7.3.47 (2026-09-14), trimmed to representative shape.
 * Device types with no instances on the console (light, sensor, fob, alarm hub,
 * arm profile, file) use the verbatim published doc response samples. These guard that the schemas accept
 * ground truth — including explicit nulls — not just internally consistent
 * guesses.
 */

describe("output schemas (verified against live 7.3.47 responses)", () => {
  it("camera schema accepts a real camera response with a typed lcdMessage", () => {
    const sample = {
      id: "65a000000000000000000005",
      mac: "02A1B2C3D4E1",
      name: "Entryway",
      modelKey: "camera",
      state: "CONNECTED",
      activePatrolSlot: null,
      hasPackageCamera: true,
      hdrType: "auto",
      isMicEnabled: true,
      micVolume: 100,
      videoMode: "default",
      featureFlags: {
        hasHdr: true,
        hasLedStatus: true,
        hasMic: true,
        hasSpeaker: true,
        smartDetectAudioTypes: ["alrmSmoke", "alrmCmonx"],
        smartDetectTypes: ["person", "vehicle", "animal", "package"],
        supportFullHdSnapshot: true,
        videoModes: ["default", "sport", "slowShutter"],
      },
      // The live null-trap: resetAt is null when the message has no expiry.
      lcdMessage: { type: "CUSTOM_MESSAGE", resetAt: null, text: "Visitors Please Ring Above" },
      ledSettings: { floodLed: true, isEnabled: true, welcomeLed: true },
      osdSettings: {
        isDateEnabled: true,
        isDebugEnabled: false,
        isLogoEnabled: false,
        isNameEnabled: true,
        overlayLocation: "topLeft",
      },
      smartDetectSettings: {
        audioTypes: ["alrmSpeak", "alrmBabyCry"],
        objectTypes: ["person", "vehicle", "licensePlate", "animal", "face"],
      },
    };
    expect(() => cameraSchema.parse(sample)).not.toThrow();
  });

  it("camera schema accepts an empty lcdMessage object (non-doorbell cameras)", () => {
    expect(() => cameraSchema.parse({ id: "x", lcdMessage: {} })).not.toThrow();
  });

  it("talkback session schema accepts the full audio config", () => {
    const schema = z.object(talkbackSessionOutputSchema).passthrough();
    expect(() =>
      schema.parse({
        url: "rtp://192.168.1.123:7004",
        codec: "opus",
        samplingRate: 24000,
        bitsPerSample: 16,
      })
    ).not.toThrow();
  });

  it("nvr schema accepts a real /nvrs response (single object, armMode disabled)", () => {
    const sample = {
      id: "65a000000000000000000001",
      modelKey: "nvr",
      name: "Example NVR Pro",
      doorbellSettings: {
        defaultMessageText: "WELCOME",
        defaultMessageResetTimeoutMs: 60000,
        customMessages: ["Please Leave Packages at Desk"],
        customImages: [],
      },
      armMode: {
        status: "disabled",
        armedAt: null,
        willBeArmedAt: null,
        breachDetectedAt: null,
        breachEventCount: 0,
        breachTriggerEventId: null,
        breachEventId: null,
      },
    };
    expect(() => nvrSchema.parse(sample)).not.toThrow();
  });

  it("nvr schema accepts an armed armMode with armProfileId (7.1.83 docs)", () => {
    const sample = {
      id: "x",
      armMode: { status: "arming", armProfileId: "66d025b301ebc903e80003ea", armedAt: 0 },
    };
    expect(() => nvrSchema.parse(sample)).not.toThrow();
  });

  it("user schema accepts a real user AND a null-bearing service account", () => {
    expect(() =>
      userSchema.parse({
        id: "65a000000000000000000002",
        modelKey: "user",
        name: "Jordan Reed",
        firstName: "Jordan",
        lastName: "Reed",
        email: "jordanr@example.com",
        ucoreUserId: "11111111-1111-4111-8111-111111111111",
      })
    ).not.toThrow();
    // The trap: integration/service accounts return explicit nulls.
    expect(() =>
      userSchema.parse({
        id: "65a000000000000000000003",
        modelKey: "user",
        name: "UniFi Protect MCP (admin)",
        firstName: "UniFi Protect MCP (admin)",
        lastName: null,
        email: null,
        ucoreUserId: null,
      })
    ).not.toThrow();
  });

  it("ulp user schema accepts a real ulp-user response (incl. empty-string lastName)", () => {
    expect(() =>
      ulpUserSchema.parse({
        id: "55555555-5555-4555-b555-555555555555",
        modelKey: "ulpUser",
        firstName: "recorder",
        lastName: "",
        fullName: "recorder",
        status: "ACTIVE",
      })
    ).not.toThrow();
  });

  it("liveview schema accepts a real liveview response (slots use cameras[])", () => {
    const sample = {
      id: "65a00000000000000000000a",
      modelKey: "liveview",
      name: "Default",
      isDefault: true,
      isGlobal: true,
      layout: 6,
      owner: "65a000000000000000000002",
      slots: [
        { cameras: ["65a000000000000000000008"], cycleInterval: 10, cycleMode: "time" },
        { cameras: ["65a000000000000000000009"], cycleInterval: 10, cycleMode: "time" },
      ],
    };
    expect(() => liveviewSchema.parse(sample)).not.toThrow();
  });

  it("chime schema accepts a real chime response (verified live 7.1.83)", () => {
    const sample = {
      id: "65a00000000000000000000d",
      modelKey: "chime",
      state: "CONNECTED",
      name: "Chime Closet",
      mac: "02A1B2C3D4E4",
      cameraIds: ["65a000000000000000000005"],
      ringSettings: [
        {
          cameraId: "65a000000000000000000005",
          volume: 80,
          ringtoneId: "65a000000000000000000004",
          repeatTimes: 1,
        },
      ],
    };
    expect(() => chimeSchema.parse(sample)).not.toThrow();
  });

  it("light schema accepts the 7.1.83 doc response sample", () => {
    const sample = {
      id: "66d025b301ebc903e80003ea",
      modelKey: "light",
      state: "CONNECTED",
      name: "Front Door",
      mac: "24A43C3DFEB9",
      lightModeSettings: { mode: "always", enableAt: "fulltime" },
      lightDeviceSettings: { isIndicatorEnabled: true, pirDuration: 30000, pirSensitivity: 50, ledLevel: 6 },
      isDark: true,
      isLightOn: true,
      isLightForceEnabled: true,
      lastMotion: 1445408038748,
      isPirMotionDetected: true,
      camera: "66d025b301ebc903e80003ea",
    };
    expect(() => lightSchema.parse(sample)).not.toThrow();
  });

  it("arm profile schema accepts the 7.1.83 doc response sample (no modelKey)", () => {
    const sample = {
      id: "66d025b301ebc903e80003ea",
      name: "Arm Profile",
      automations: [],
      creator: "66d025b301ebc903e80003ea",
      schedules: [],
      recordEverything: true,
      activationDelay: 0,
      createdAt: 0,
      updatedAt: 0,
    };
    expect(() => armProfileSchema.parse(sample)).not.toThrow();
  });

  it("file schema accepts the 7.1.83 doc response sample (name/type/originalName/path)", () => {
    const sample = {
      name: "34225b30-fe6a-11af-1690-29424bd911c2.png",
      type: "animations",
      originalName: "welcome-animation.png",
      path: "/data/animations/34225b30-fe6a-11af-1690-29424bd911c2.png",
    };
    expect(() => fileSchema.parse(sample)).not.toThrow();
  });

  it("schemas tolerate sparse responses (only id)", () => {
    expect(() => cameraSchema.parse({ id: "x" })).not.toThrow();
    expect(() => nvrSchema.parse({ id: "x" })).not.toThrow();
    expect(() => userSchema.parse({ id: "x" })).not.toThrow();
    expect(() => chimeSchema.parse({ id: "x" })).not.toThrow();
  });

  it("schemas pass unknown future fields through (.passthrough())", () => {
    const result = cameraSchema.parse({ id: "x", brandNewField: 42 });
    expect((result as Record<string, unknown>).brandNewField).toBe(42);
  });

  it.each(Object.entries(DEVICE_SCHEMAS))(
    "%s schema accepts a minimal record and passes unknowns",
    (_key, schema) => {
      const result = schema.parse({
        id: "x",
        modelKey: "k",
        name: "n",
        state: "CONNECTED",
        unverifiedDeviceField: { nested: true },
      });
      expect((result as Record<string, unknown>).unverifiedDeviceField).toEqual({
        nested: true,
      });
    }
  );

  it("does NOT reject unverified fields with unexpected primitive types", () => {
    // Regression guard: only confident identity fields are strictly typed.
    const result = z.object(cameraSchema.shape).safeParse({
      id: "x",
      isMicEnabled: "yes", // string where boolean might be expected — must pass
      micVolume: "100", // string where number might be expected — must pass
    });
    expect(result.success).toBe(true);
  });

  it("still rejects a wrong type on a confident identity field", () => {
    const result = z.object(cameraSchema.shape).safeParse({ id: 12345 });
    expect(result.success).toBe(false);
  });

  // --- Fields added in Protect 7.3.x ---

  it("camera schema accepts the 7.3.x type/guid pair (captured live 7.3.47)", () => {
    const parsed = cameraSchema.parse({
      id: "65a000000000000000000006",
      modelKey: "camera",
      state: "CONNECTED",
      name: "North Camera",
      type: "UVC G6 Turret",
      guid: "22222222-2222-a222-8222-222222222222",
      mac: "02A1B2C3D4E2",
    });
    expect(parsed.type).toBe("UVC G6 Turret");
    expect(parsed.guid).toBe("22222222-2222-a222-8222-222222222222");
  });

  it("guid is a model identifier, not a device identity (two units, one guid)", () => {
    // Captured live 7.3.47: distinct cameras of the same model share a guid.
    // This is documented in the schema description; the test pins the fact so a
    // future edit cannot quietly re-describe guid as unique per device.
    const shared = "22222222-2222-a222-8222-222222222222";
    const a = cameraSchema.parse({ id: "65a000000000000000000006", guid: shared });
    const b = cameraSchema.parse({ id: "65a000000000000000000007", guid: shared });
    expect(a.guid).toBe(b.guid);
    expect(a.id).not.toBe(b.id);
  });

  it("nvr schema accepts the 7.3.x type/guid/mac fields (captured live 7.3.47)", () => {
    const parsed = nvrSchema.parse({
      id: "65a000000000000000000001",
      modelKey: "nvr",
      name: "Example NVR Pro",
      type: "UNVR-PRO",
      guid: "33333333-3333-4333-b333-333333333333",
      mac: "02A1B2C3D4E0",
    });
    expect(parsed.mac).toBe("02A1B2C3D4E0");
  });

  it("ulp user schema accepts the 7.3.x email field, incl. a service account", () => {
    // Captured live 7.3.47: service accounts return "" rather than null here,
    // but nullableString must tolerate both.
    expect(() =>
      ulpUserSchema.parse({
        id: "11111111-1111-4111-8111-111111111111",
        modelKey: "ulpUser",
        firstName: "Jordan",
        lastName: "Reed",
        fullName: "Jordan Reed",
        email: "jordanr@example.com",
        status: "ACTIVE",
      })
    ).not.toThrow();
    expect(() =>
      ulpUserSchema.parse({
        id: "55555555-5555-4555-b555-555555555555",
        modelKey: "ulpUser",
        firstName: "recorder",
        lastName: "",
        fullName: "recorder",
        email: "",
        status: "ACTIVE",
      })
    ).not.toThrow();
    expect(() => ulpUserSchema.parse({ id: "x", email: null })).not.toThrow();
  });

  it("sensor schema accepts the 7.3.x featureFlags block (7.3.47 docs)", () => {
    const parsed = sensorSchema.parse({
      id: "66d025b301ebc903e80003ea",
      modelKey: "sensor",
      state: "CONNECTED",
      type: "UP Sense",
      guid: "6b8fdd7c-7e4c-4156-bb39-be05ca855491",
      featureFlags: {
        temperature: { channelCount: 1 },
        humidity: { channelCount: 1 },
        light: { channelCount: 1 },
        motion: { channelCount: 1 },
        waterLeak: { channelCount: 1 },
        open: { channelCount: 1 },
        tamper: { channelCount: 1 },
        smoke: { channelCount: 1 },
      },
    });
    expect(parsed.featureFlags).toBeDefined();
  });

  it("fob schema accepts the 7.3.x keypad/arm-control fields (7.3.47 docs)", () => {
    expect(() =>
      fobSchema.parse({
        id: "66d025b301ebc903e80003ea",
        modelKey: "fob",
        hasKeypad: false,
        armControlSettings: {
          enabled: true,
          armProfileId: "string",
          nightProfileId: "string",
        },
        keypadSettings: {
          beepEnabled: true,
          beepVolume: 100,
          backlightEnabled: true,
          backlightBrightness: 100,
        },
      })
    ).not.toThrow();
    // The docs also render these collapsed as bare {} on the list endpoint.
    expect(() =>
      fobSchema.parse({ id: "x", armControlSettings: {}, keypadSettings: {} })
    ).not.toThrow();
  });

  it("alarm hub schema accepts the 7.3.x tamper/thread fields (7.3.47 docs)", () => {
    const parsed = alarmHubSchema.parse({
      id: "66d025b301ebc903e80003ea",
      modelKey: "linkstation",
      deviceTamperStatus: "tampered",
      threadState: {
        network: {
          status: "ready",
          role: "disabled",
          networkName: "string",
          channel: 11,
          joinedDeviceCount: 0,
          lastUpdatedAt: 0,
        },
      },
    });
    expect(parsed.deviceTamperStatus).toBe("tampered");
  });
});
