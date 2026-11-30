import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { AppShell } from "@/components/AppShell";
import { PageIntro } from "@/components/PageIntro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAppState } from "@/lib/app-context";
import { modules } from "@/lib/hydroponics-data";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: pageMeta("Grow School | Profile", "Manage your local learning preferences and garden data.") }),
  component: ProfilePage,
});

function ProfilePage() {
  const { settings, updateSettings, projects, gardenReady, makeBackup, restoreBackup, resetAllData } = useAppState();
  const [message, setMessage] = useState("");
  const [dataBusy, setDataBusy] = useState(false);
  const backupInput = useRef<HTMLInputElement>(null);
  const completedLessons = modules.flatMap((module) => module.lessons).filter((lesson) => settings.completedLessonIds.includes(lesson.id)).length;

  function exportData() {
    const file = new Blob([JSON.stringify(makeBackup(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "grow-school-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("Your backup file has been downloaded.");
  }

  async function importData(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file || !window.confirm("Importing this backup will replace your current preferences and garden records. Continue?")) return;
    setDataBusy(true);
    setMessage("");
    try {
      const backup: unknown = JSON.parse(await file.text());
      await restoreBackup(backup);
      setMessage("Your backup has been restored.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That backup could not be restored.");
    } finally {
      setDataBusy(false);
    }
  }

  async function resetData() {
    if (!window.confirm("Reset all Grow School settings, learning progress, DIY checklists, and garden records on this device? This cannot be undone.")) return;
    setDataBusy(true);
    setMessage("");
    try {
      await resetAllData();
      setMessage("All Grow School data on this device has been reset.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Your data could not be reset.");
    } finally {
      setDataBusy(false);
    }
  }

  return (
    <AppShell>
      <PageIntro eyebrow="Your preferences" title="Profile & settings" description="Personalize Grow School and review the learning and garden activity saved on this device." />
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="space-y-5 border-t border-border pt-5">
          <h2 className="font-display text-2xl">Your details</h2>
          <div className="space-y-2"><Label htmlFor="display-name">Display name</Label><Input id="display-name" value={settings.displayName} onChange={(event) => updateSettings({ displayName: event.target.value })} placeholder="Optional" /></div>
          <div className="flex items-center justify-between gap-4 border-y border-border py-4"><div><p className="font-medium">Dark mode</p><p className="text-sm text-muted-foreground">Change the app’s appearance.</p></div><Switch checked={settings.darkMode} onCheckedChange={(checked) => updateSettings({ darkMode: checked })} aria-label="Dark mode" /></div>
          <div className="flex flex-wrap gap-3"><Button variant={settings.units === "metric" ? "default" : "outline"} onClick={() => updateSettings({ units: "metric" })}>Metric</Button><Button variant={settings.units === "imperial" ? "default" : "outline"} onClick={() => updateSettings({ units: "imperial" })}>Imperial</Button></div>
        </section>
        <section className="space-y-6 border-t border-border pt-5">
          <div><h2 className="font-display text-2xl">Your activity</h2><dl className="mt-4 grid grid-cols-2 gap-3"><div className="border-b border-border py-3"><dt className="text-sm text-muted-foreground">Lessons completed</dt><dd className="mt-1 text-2xl font-semibold">{completedLessons}</dd></div><div className="border-b border-border py-3"><dt className="text-sm text-muted-foreground">Garden projects</dt><dd className="mt-1 text-2xl font-semibold">{projects.length}</dd></div><div className="border-b border-border py-3"><dt className="text-sm text-muted-foreground">DIY projects completed</dt><dd className="mt-1 text-2xl font-semibold">{settings.completedDiyIds.length}</dd></div></dl></div>
          <div>
            <h2 className="font-display text-xl">Your data</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Keep a copy of your progress and garden records. The backup is stored as a JSON file on your device.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={exportData} disabled={dataBusy || !gardenReady}>Export backup</Button>
              <Button type="button" variant="outline" onClick={() => backupInput.current?.click()} disabled={dataBusy || !gardenReady}>Import backup</Button>
              <input ref={backupInput} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose a Grow School backup file" onChange={(event) => void importData(event)} />
              <Button type="button" variant="outline" onClick={() => void resetData()} disabled={dataBusy || !gardenReady}>Reset all data</Button>
            </div>
            {!gardenReady ? <p className="mt-2 text-sm text-muted-foreground">Your garden records are still loading.</p> : null}
            {message ? <p className="mt-2 text-sm text-primary" role="status">{message}</p> : null}
          </div>
          <div className="border-t border-border pt-5"><h2 className="font-display text-xl">About Grow School</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">A beginner-friendly guide to growing food without soil. Use crop ranges as references, follow product labels, and make measured changes as plants respond.</p></div>
        </section>
      </div>
    </AppShell>
  );
}