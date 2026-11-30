import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  clearSettings,
  defaultSettings,
  isAppSettings,
  readSettings,
  saveSettings,
  type AppSettings,
} from "@/lib/app-storage";
import {
  deleteJournalEntry,
  getGardenSnapshot,
  replaceGardenSnapshot,
  saveJournalEntry,
  saveProject,
  type GardenProject,
  type GardenSnapshot,
  type JournalEntry,
} from "@/lib/garden-db";

type BackupFile = {
  application: "Grow School";
  version: 1;
  exportedAt: string;
  settings: AppSettings;
  garden: GardenSnapshot;
};

type AppContextValue = {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleLesson: (lessonId: string) => void;
  toggleDiyStep: (projectId: string, step: number) => void;
  toggleDiyCompleted: (projectId: string) => void;
  projects: GardenProject[];
  entries: JournalEntry[];
  gardenReady: boolean;
  gardenError: string | null;
  persistProject: (project: GardenProject) => Promise<void>;
  removeProject: (projectId: string) => Promise<void>;
  persistEntry: (entry: JournalEntry) => Promise<void>;
  removeEntry: (entryId: string) => Promise<void>;
  makeBackup: () => BackupFile;
  restoreBackup: (backup: unknown) => Promise<void>;
  resetAllData: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isGardenProject(value: unknown): value is GardenProject {
  if (!isRecord(value)) return false;
  return typeof value["id"] === "string" && value["id"].trim().length > 0 &&
    typeof value["name"] === "string" && value["name"].trim().length > 0 &&
    typeof value["plant"] === "string" && value["plant"].trim().length > 0 &&
    typeof value["system"] === "string" && value["system"].trim().length > 0 &&
    isDateOnly(value["plantedAt"]) &&
    typeof value["plantCount"] === "number" && Number.isInteger(value["plantCount"]) && value["plantCount"] >= 1 &&
    typeof value["durationDays"] === "number" && Number.isInteger(value["durationDays"]) && value["durationDays"] >= 1 &&
    typeof value["notes"] === "string" &&
    typeof value["stage"] === "number" && Number.isInteger(value["stage"]) && value["stage"] >= 0 && value["stage"] < 5;
}

function isJournalEntry(value: unknown, projectIds: Set<string>): value is JournalEntry {
  if (!isRecord(value)) return false;
  const photo = value["photoDataUrl"];
  return typeof value["id"] === "string" && value["id"].trim().length > 0 &&
    typeof value["projectId"] === "string" && projectIds.has(value["projectId"]) &&
    isDateOnly(value["date"]) &&
    (value["heightCm"] === null || (typeof value["heightCm"] === "number" && Number.isFinite(value["heightCm"]) && value["heightCm"] >= 0)) &&
    typeof value["waterChanged"] === "boolean" &&
    (value["ph"] === null || (typeof value["ph"] === "number" && Number.isFinite(value["ph"]) && value["ph"] >= 0 && value["ph"] <= 14)) &&
    (value["ec"] === null || (typeof value["ec"] === "number" && Number.isFinite(value["ec"]) && value["ec"] >= 0)) &&
    typeof value["observations"] === "string" &&
    (photo === null || (typeof photo === "string" && /^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/]+={0,2}$/i.test(photo)));
}

export function isGardenSnapshot(value: unknown): value is GardenSnapshot {
  if (!isRecord(value) || !Array.isArray(value["projects"]) || !Array.isArray(value["entries"])) return false;
  const projects = value["projects"];
  const entries = value["entries"];
  if (!projects.every(isGardenProject) || !entries.every((entry) => isRecord(entry))) return false;
  const projectIds = new Set(projects.map((project) => project.id));
  const entryIds = entries.map((entry) => entry["id"]);
  return projectIds.size === projects.length &&
    entryIds.every((id) => typeof id === "string") &&
    new Set(entryIds).size === entryIds.length &&
    entries.every((entry) => isJournalEntry(entry, projectIds));
}

export function isBackupFile(value: unknown): value is BackupFile {
  if (!isRecord(value)) return false;
  return value["application"] === "Grow School" && value["version"] === 1 &&
    typeof value["exportedAt"] === "string" && Number.isFinite(Date.parse(value["exportedAt"])) &&
    isAppSettings(value["settings"]) && isGardenSnapshot(value["garden"]);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [settingsReady, setSettingsReady] = useState(false);
  const [garden, setGarden] = useState<GardenSnapshot>({ projects: [], entries: [] });
  const [gardenReady, setGardenReady] = useState(false);
  const [gardenError, setGardenError] = useState<string | null>(null);

  useEffect(() => {
    setSettings(readSettings());
    setSettingsReady(true);
    void getGardenSnapshot().then((snapshot) => {
      setGarden(snapshot);
      setGardenError(null);
    }).catch((error: unknown) => {
      setGardenError(error instanceof Error ? error.message : "Local garden storage is unavailable.");
    }).finally(() => setGardenReady(true));
  }, []);

  useEffect(() => {
    if (!settingsReady) return;
    saveSettings(settings);
    document.documentElement.classList.toggle("dark", settings.darkMode);
    document.documentElement.style.colorScheme = settings.darkMode ? "dark" : "light";
  }, [settings, settingsReady]);

  const updateSettings = (patch: Partial<AppSettings>) => setSettings((current) => ({ ...current, ...patch }));
  const toggleLesson = (lessonId: string) => setSettings((current) => {
    const completed = new Set(current.completedLessonIds);
    if (completed.has(lessonId)) completed.delete(lessonId);
    else completed.add(lessonId);
    return { ...current, completedLessonIds: [...completed] };
  });
  const toggleDiyStep = (projectId: string, step: number) => setSettings((current) => {
    const checked = new Set(current.diyChecklists[projectId] ?? []);
    if (checked.has(step)) checked.delete(step);
    else checked.add(step);
    return { ...current, diyChecklists: { ...current.diyChecklists, [projectId]: [...checked] } };
  });
  const toggleDiyCompleted = (projectId: string) => setSettings((current) => ({
    ...current,
    completedDiyIds: current.completedDiyIds.includes(projectId)
      ? current.completedDiyIds.filter((id) => id !== projectId)
      : [...current.completedDiyIds, projectId],
  }));

  const persistProject = async (project: GardenProject) => {
    await saveProject(project);
    setGarden((current) => ({ ...current, projects: [project, ...current.projects.filter((item) => item.id !== project.id)] }));
    setGardenError(null);
  };
  const removeProject = async (projectId: string) => {
    const next = { projects: garden.projects.filter((project) => project.id !== projectId), entries: garden.entries.filter((entry) => entry.projectId !== projectId) };
    await replaceGardenSnapshot(next);
    setGarden(next);
    setGardenError(null);
  };
  const persistEntry = async (entry: JournalEntry) => {
    await saveJournalEntry(entry);
    setGarden((current) => ({ ...current, entries: [entry, ...current.entries.filter((item) => item.id !== entry.id)] }));
    setGardenError(null);
  };
  const removeEntry = async (entryId: string) => {
    await deleteJournalEntry(entryId);
    setGarden((current) => ({ ...current, entries: current.entries.filter((entry) => entry.id !== entryId) }));
    setGardenError(null);
  };

  const makeBackup = (): BackupFile => ({
    application: "Grow School",
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    garden,
  });

  const restoreBackup = async (backup: unknown) => {
    if (!isRecord(backup)) throw new Error("That file is not a Grow School backup.");
    if (!isBackupFile(backup)) {
      throw new Error("The backup file is incomplete or from an unsupported version.");
    }
    await replaceGardenSnapshot(backup.garden);
    saveSettings(backup.settings);
    setSettings(backup.settings);
    setGarden(backup.garden);
    setGardenError(null);
  };

  const resetAllData = async () => {
    const empty = { projects: [], entries: [] };
    await replaceGardenSnapshot(empty);
    clearSettings();
    setSettings(defaultSettings);
    setGarden(empty);
    setGardenError(null);
  };

  const value = useMemo<AppContextValue>(() => ({
    settings, updateSettings, toggleLesson, toggleDiyStep, toggleDiyCompleted,
    projects: garden.projects, entries: garden.entries, gardenReady, gardenError,
    persistProject, removeProject, persistEntry, removeEntry, makeBackup, restoreBackup, resetAllData,
  }), [settings, garden, gardenReady, gardenError]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useAppState must be used inside AppProvider.");
  return value;
}