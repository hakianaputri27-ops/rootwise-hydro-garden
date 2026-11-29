import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, Pencil, Plus, Trash2, X } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { PageIntro } from "@/components/PageIntro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppState } from "@/lib/app-context";
import { plants, systems } from "@/lib/hydroponics-data";
import { formatLength } from "@/lib/formatters";
import { pageMeta } from "@/lib/seo";
import type { GardenProject, JournalEntry } from "@/lib/garden-db";

export const Route = createFileRoute("/garden")({
  head: () => ({ meta: pageMeta("Grow School | My Garden", "Keep your hydroponic growing projects organized on this device.") }),
  component: GardenPage,
});

function GardenPage() {
  const { projects, entries, settings, gardenReady, gardenError, persistProject, removeProject, persistEntry, removeEntry } = useAppState();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  async function addProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    const project: GardenProject = {
      id: crypto.randomUUID(),
      name: String(data.get("name") ?? ""),
      plant: String(data.get("plant") ?? "Lettuce"),
      system: String(data.get("system") ?? "Kratky method"),
      plantedAt: String(data.get("plantedAt") ?? new Date().toISOString().slice(0, 10)),
      plantCount: Number(data.get("plantCount")) || 1,
      durationDays: plants.find((plant) => plant.name === data.get("plant"))?.days ?? 35,
      notes: String(data.get("notes") ?? ""),
      stage: 0,
    };
    try {
      setFormError("");
      await persistProject(project);
      form.reset();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The project could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <PageIntro eyebrow="Your growing space" title="My garden" description="Keep the plants you’re tending close at hand. Your garden records stay on this device." />
      <section className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <form onSubmit={addProject} className="space-y-4 border-t border-border pt-5">
          <h2 className="font-display text-2xl">Start a project</h2>
          <div className="space-y-2"><Label htmlFor="project-name">Project name</Label><Input id="project-name" name="name" required placeholder="Balcony lettuce" /></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="plant">Plant</Label><select id="plant" name="plant" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{plants.map((plant) => <option key={plant.id}>{plant.name}</option>)}</select></div>
            <div className="space-y-2"><Label htmlFor="system">System</Label><select id="system" name="system" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{systems.map((system) => <option key={system.id}>{system.name}</option>)}</select></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="plantedAt">Planting date</Label><Input id="plantedAt" name="plantedAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></div>
            <div className="space-y-2"><Label htmlFor="plantCount">Number of plants</Label><Input id="plantCount" name="plantCount" type="number" min="1" step="1" defaultValue="1" required /></div>
          </div>
          <div className="space-y-2"><Label htmlFor="notes">Notes</Label><textarea id="notes" name="notes" rows={3} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" placeholder="Anything to remember about this grow" /></div>
          <Button type="submit" disabled={saving || !gardenReady}>{saving ? "Saving…" : "Add project"}</Button>
          {formError ? <p className="text-sm text-destructive" role="alert">{formError}</p> : null}
          {gardenError ? <p className="text-sm text-destructive">{gardenError}</p> : null}
        </form>
        <section aria-labelledby="projects-title" className="border-t border-border pt-5">
          <div className="flex items-baseline justify-between gap-3"><h2 id="projects-title" className="font-display text-2xl">Growing projects</h2><span className="text-sm text-muted-foreground">{projects.length} total</span></div>
          {!gardenReady ? <p className="mt-5 text-sm text-muted-foreground">Loading your garden…</p> : projects.length === 0 ? <p className="mt-5 text-sm leading-6 text-muted-foreground">Your garden is empty for now. Add a project to begin tracking a crop.</p> : <div className="mt-4 divide-y divide-border">{projects.map((project) => <article key={project.id} className="py-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><h3 className="font-display text-xl">{project.name}</h3><p className="mt-1 text-sm text-muted-foreground">{project.plant} · {project.plantCount} plants · {project.system}</p><p className="mt-1 text-xs text-muted-foreground">Planted {project.plantedAt}</p>{project.notes ? <p className="mt-3 max-w-prose text-sm leading-6">{project.notes}</p> : null}</div><Button variant="outline" size="sm" onClick={() => { if (window.confirm(`Delete ${project.name} and its garden records?`)) void removeProject(project.id).catch((error: unknown) => setFormError(error instanceof Error ? error.message : "The project could not be removed.")); }}>Remove project</Button></div><ProjectJournal project={project} entries={entries.filter((entry) => entry.projectId === project.id)} units={settings.units} persistEntry={persistEntry} removeEntry={removeEntry} /></article>)}</div>}
        </section>
      </section>
    </AppShell>
  );
}

async function compressPhoto(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file for the journal photo.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This photo could not be prepared for storage.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error("This photo could not be prepared for storage.")), "image/jpeg", 0.82);
    });
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("This photo could not be read."));
      reader.onerror = () => reject(new Error("This photo could not be read."));
      reader.readAsDataURL(blob);
    });
  } finally {
    bitmap.close();
  }
}

function ProjectJournal({
  project,
  entries,
  units,
  persistEntry,
  removeEntry,
}: {
  project: GardenProject;
  entries: JournalEntry[];
  units: "metric" | "imperial";
  persistEntry: (entry: JournalEntry) => Promise<void>;
  removeEntry: (entryId: string) => Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [waterChanged, setWaterChanged] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const sortedEntries = [...entries].sort((a, b) => b.date.localeCompare(a.date));

  function startNewEntry() {
    setEditingEntry(null);
    setWaterChanged(false);
    setPhotoDataUrl(null);
    setMessage("");
    setFormOpen(true);
  }

  function editEntry(entry: JournalEntry) {
    setEditingEntry(entry);
    setWaterChanged(entry.waterChanged);
    setPhotoDataUrl(entry.photoDataUrl);
    setMessage("");
    setFormOpen(true);
  }

  async function submitEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const readOptionalNumber = (name: string) => {
      const raw = String(formData.get(name) ?? "").trim();
      if (!raw) return null;
      const value = Number(raw);
      return Number.isFinite(value) ? value : null;
    };
    const heightInput = readOptionalNumber("height");
    const entry: JournalEntry = {
      id: editingEntry?.id ?? crypto.randomUUID(),
      projectId: project.id,
      date: String(formData.get("date") ?? today),
      heightCm: heightInput === null ? null : heightInput * (units === "metric" ? 1 : 2.54),
      waterChanged,
      ph: readOptionalNumber("ph"),
      ec: readOptionalNumber("ec"),
      observations: String(formData.get("observations") ?? "").trim(),
      photoDataUrl,
    };
    setSaving(true);
    setMessage("");
    try {
      await persistEntry(entry);
      setEditingEntry(null);
      setWaterChanged(false);
      setPhotoDataUrl(null);
      setFormOpen(false);
      setMessage("Journal entry saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The journal entry could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEntry(entry: JournalEntry) {
    if (!window.confirm(`Delete the journal entry from ${entry.date}?`)) return;
    try {
      await removeEntry(entry.id);
      setMessage("Journal entry removed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The journal entry could not be removed.");
    }
  }

  return (
    <div className="mt-5 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h4 className="font-semibold">Garden journal</h4><p className="mt-1 text-sm text-muted-foreground">{entries.length} {entries.length === 1 ? "entry" : "entries"} · Track growth and water checks.</p></div>
        <Button size="sm" variant={formOpen && !editingEntry ? "outline" : "default"} onClick={() => formOpen && !editingEntry ? setFormOpen(false) : startNewEntry()}><Plus aria-hidden="true" />{formOpen && !editingEntry ? "Close form" : "Add entry"}</Button>
      </div>

      {formOpen ? <form key={editingEntry?.id ?? "new-entry"} onSubmit={submitEntry} className="mt-4 space-y-4 border-l-2 border-primary pl-4">
        <div className="flex items-center justify-between gap-3"><h5 className="font-medium">{editingEntry ? "Edit journal entry" : "New journal entry"}</h5><Button type="button" variant="ghost" size="icon" aria-label="Close journal form" onClick={() => { setFormOpen(false); setEditingEntry(null); }}><X aria-hidden="true" /></Button></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor={`entry-date-${project.id}`}>Date</Label><Input id={`entry-date-${project.id}`} name="date" type="date" defaultValue={editingEntry?.date ?? today} required /></div>
          <div className="space-y-2"><Label htmlFor={`entry-height-${project.id}`}>Plant height ({units === "metric" ? "cm" : "in"})</Label><Input id={`entry-height-${project.id}`} name="height" type="number" min="0" step="0.1" defaultValue={editingEntry?.heightCm === null || editingEntry?.heightCm === undefined ? "" : (editingEntry.heightCm / (units === "metric" ? 1 : 2.54)).toFixed(1)} /></div>
          <div className="space-y-2"><Label htmlFor={`entry-ph-${project.id}`}>pH</Label><Input id={`entry-ph-${project.id}`} name="ph" type="number" min="0" max="14" step="0.01" defaultValue={editingEntry?.ph ?? ""} /></div>
          <div className="space-y-2"><Label htmlFor={`entry-ec-${project.id}`}>EC (mS/cm)</Label><Input id={`entry-ec-${project.id}`} name="ec" type="number" min="0" step="0.01" defaultValue={editingEntry?.ec ?? ""} /></div>
        </div>
        <label className="flex items-center gap-3 text-sm" htmlFor={`entry-water-${project.id}`}><input id={`entry-water-${project.id}`} type="checkbox" checked={waterChanged} onChange={(event) => setWaterChanged(event.target.checked)} className="size-4 accent-primary" />Changed the water</label>
        <div className="space-y-2"><Label htmlFor={`entry-observations-${project.id}`}>Observations</Label><textarea id={`entry-observations-${project.id}`} name="observations" rows={3} defaultValue={editingEntry?.observations ?? ""} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" placeholder="New leaves, root color, or anything you noticed" /></div>
        <div className="space-y-2"><Label htmlFor={`entry-photo-${project.id}`}>Photo</Label><Input id={`entry-photo-${project.id}`} type="file" accept="image/*" capture="environment" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (!file) return; void compressPhoto(file).then((photo) => { setPhotoDataUrl(photo); setMessage(""); }).catch((error: unknown) => setMessage(error instanceof Error ? error.message : "This photo could not be read.")); }} /></div>
        {photoDataUrl ? <div className="flex items-center gap-3"><img src={photoDataUrl} alt="Journal photo preview" className="size-20 rounded-md object-cover" /><Button type="button" variant="ghost" size="icon" aria-label="Remove photo" onClick={() => setPhotoDataUrl(null)}><Trash2 aria-hidden="true" /></Button></div> : null}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving ? "Saving…" : editingEntry ? "Save changes" : "Save entry"}</Button><Button type="button" variant="outline" onClick={() => { setFormOpen(false); setEditingEntry(null); }} disabled={saving}>Cancel</Button></div>
      </form> : null}

      {message ? <p className="mt-3 text-sm text-primary" role="status">{message}</p> : null}
      {sortedEntries.length > 0 ? <ol className="mt-4 divide-y divide-border">{sortedEntries.map((entry) => <li key={entry.id} className="flex flex-wrap items-start justify-between gap-4 py-4"><div className="flex min-w-0 items-start gap-3">{entry.photoDataUrl ? <img src={entry.photoDataUrl} alt="Garden journal photo" className="size-16 shrink-0 rounded-md object-cover" /> : <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground"><Camera className="size-4" aria-hidden="true" /></span>}<div className="min-w-0"><p className="font-medium">{formatJournalDate(entry.date)}</p><p className="mt-1 text-sm text-muted-foreground">{[entry.heightCm === null ? null : `Height ${formatLength(entry.heightCm, units)}`, entry.ph === null ? null : `pH ${entry.ph}`, entry.ec === null ? null : `EC ${entry.ec} mS/cm`, entry.waterChanged ? "Water changed" : null].filter(Boolean).join(" · ") || "No measurements recorded"}</p>{entry.observations ? <p className="mt-2 max-w-prose text-sm leading-6">{entry.observations}</p> : null}</div></div><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Edit journal entry from ${entry.date}`} onClick={() => editEntry(entry)}><Pencil aria-hidden="true" /></Button><Button variant="ghost" size="icon" aria-label={`Delete journal entry from ${entry.date}`} onClick={() => void deleteEntry(entry)}><Trash2 aria-hidden="true" /></Button></div></li>)}</ol> : <p className="mt-4 text-sm text-muted-foreground">No journal entries yet.</p>}
    </div>
  );
}

function formatJournalDate(date: string) {
  const value = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(value.getTime()) ? date : new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(value);
}