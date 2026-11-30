import { describe, expect, it } from "vitest";

import { isBackupFile, isGardenSnapshot } from "@/lib/app-context";
import { defaultSettings } from "@/lib/app-storage";

const project = {
  id: "lettuce-1",
  name: "Balcony lettuce",
  plant: "Lettuce",
  system: "Kratky method",
  plantedAt: "2026-11-30",
  plantCount: 2,
  durationDays: 35,
  notes: "",
  stage: 1,
};

const entry = {
  id: "entry-1",
  projectId: project.id,
  date: "2026-11-30",
  heightCm: 8,
  waterChanged: false,
  ph: 6.2,
  ec: 1.2,
  observations: "New leaves",
  photoDataUrl: null,
};

const garden = { projects: [project], entries: [entry] };

describe("Grow School backup validation", () => {
  it("accepts a complete current-format backup", () => {
    expect(isBackupFile({
      application: "Grow School",
      version: 1,
      exportedAt: "2026-11-30T03:26:00.000Z",
      settings: defaultSettings,
      garden,
    })).toBe(true);
  });

  it("rejects garden journal entries that do not belong to a saved project", () => {
    expect(isGardenSnapshot({ projects: [project], entries: [{ ...entry, projectId: "missing-project" }] })).toBe(false);
  });

  it("rejects pH readings outside the supported 0–14 scale", () => {
    expect(isGardenSnapshot({ projects: [project], entries: [{ ...entry, ph: 14.1 }] })).toBe(false);
  });

  it("rejects impossible planting and journal dates", () => {
    expect(isGardenSnapshot({ projects: [{ ...project, plantedAt: "2026-02-30" }], entries: [entry] })).toBe(false);
    expect(isGardenSnapshot({ projects: [project], entries: [{ ...entry, date: "2026-02-30" }] })).toBe(false);
  });
});