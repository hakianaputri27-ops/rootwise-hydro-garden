import { createFileRoute } from "@tanstack/react-router";
import { Check, Circle } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { PageIntro } from "@/components/PageIntro";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/app-context";
import { diyProjects, modules } from "@/lib/hydroponics-data";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/learn")({
  head: () => ({ meta: pageMeta("Grow School | Learn", "Beginner hydroponics lessons, system guides, plant references, and practical growing advice.") }),
  component: LearnPage,
});

function LearnPage() {
  const { settings, toggleLesson, toggleDiyStep, toggleDiyCompleted } = useAppState();
  const lessons = modules.flatMap((module) => module.lessons);
  const completed = lessons.filter((lesson) => settings.completedLessonIds.includes(lesson.id)).length;

  return (
    <AppShell>
      <PageIntro eyebrow="Learning center" title="Learn hydroponics" description={`${completed} of ${lessons.length} lessons completed. Start with the fundamentals, then explore systems, nutrients, crops, and care.`} />
      <div className="divide-y divide-border">
        {modules.map((module, index) => (
          <section key={module.id} className="py-5">
            <h2 className="font-display text-xl">{String(index + 1).padStart(2, "0")} · {module.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{module.subtitle}</p>
            <div className="mt-3 divide-y divide-border/70">
              {module.lessons.map((lesson) => {
                const isComplete = settings.completedLessonIds.includes(lesson.id);
                return (
                  <article key={lesson.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <details className="min-w-0 flex-1">
                      <summary className="cursor-pointer list-none font-medium marker:hidden">
                        <span className="flex items-center gap-2"><Circle className="size-3 text-secondary" aria-hidden="true" />{lesson.title}</span>
                      </summary>
                      <p className="mt-2 text-sm text-muted-foreground">{lesson.summary}</p>
                      <ul className="mt-3 space-y-2 text-sm leading-6">
                        {lesson.body.map((paragraph) => <li key={paragraph}>{paragraph}</li>)}
                      </ul>
                      <p className="mt-3 text-sm font-medium text-primary">Key takeaways</p>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                        {lesson.takeaways.map((takeaway) => <li key={takeaway}>{takeaway}</li>)}
                      </ul>
                    </details>
                    <Button variant={isComplete ? "secondary" : "outline"} size="sm" onClick={() => toggleLesson(lesson.id)}>
                      <Check aria-hidden="true" />{isComplete ? "Completed" : "Mark complete"}
                    </Button>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <section id="diy" className="mt-8 scroll-mt-24 border-t border-border pt-6" aria-labelledby="diy-title">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">Build it yourself</p>
        <h2 id="diy-title" className="mt-1 font-display text-2xl">DIY hydroponic projects</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Choose a project, gather the materials, and track each build step as you go.</p>
        <div className="mt-5 divide-y divide-border">
          {diyProjects.map((project) => {
            const checkedSteps = settings.diyChecklists[project.id] ?? [];
            const isComplete = settings.completedDiyIds.includes(project.id);
            const formattedCost = new Intl.NumberFormat("en-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(project.costIdr);
            return (
              <article key={project.id} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl">{project.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{project.difficulty} · {project.duration} · About {formattedCost}</p>
                    <p className="mt-2 max-w-3xl text-sm leading-6">{project.description}</p>
                  </div>
                  <Button variant={isComplete ? "secondary" : "outline"} size="sm" onClick={() => toggleDiyCompleted(project.id)}>
                    <Check aria-hidden="true" />{isComplete ? "Completed" : "Mark complete"}
                  </Button>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{checkedSteps.length} of {project.steps.length} build steps checked</p>
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-medium text-primary">Materials, steps, and safety</summary>
                  <div className="mt-4 grid gap-5 md:grid-cols-2">
                    <div>
                      <h4 className="font-semibold">Materials</h4>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{project.materials.map((item) => <li key={item}>{item}</li>)}</ul>
                      <h4 className="mt-4 font-semibold">Tools</h4>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{project.tools.map((item) => <li key={item}>{item}</li>)}</ul>
                    </div>
                    <div>
                      <h4 className="font-semibold">Build steps</h4>
                      <ol className="mt-2 space-y-3">
                        {project.steps.map((step, index) => {
                          const checked = checkedSteps.includes(index);
                          const id = `diy-${project.id}-step-${index}`;
                          return <li key={id}><label htmlFor={id} className="flex items-start gap-3 text-sm leading-6"><input id={id} type="checkbox" checked={checked} onChange={() => toggleDiyStep(project.id, index)} className="mt-1 size-4 shrink-0 accent-primary" /><span>{step}</span></label></li>;
                        })}
                      </ol>
                    </div>
                    <div>
                      <h4 className="font-semibold">Safety</h4>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{project.safety.map((item) => <li key={item}>{item}</li>)}</ul>
                    </div>
                    <div>
                      <h4 className="font-semibold">Troubleshooting</h4>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{project.troubleshooting.map((item) => <li key={item}>{item}</li>)}</ul>
                    </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}