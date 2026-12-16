"use client";

import { use, useEffect, useState } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@searchanvil/ui";
import { apiFetch } from "@/lib/api-client";
import { resolveProjectOrg } from "@/lib/resolve-project-org";

const labels = { TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done" } as const;
type Task = { id: string; title: string; dueDate: string | null; status: keyof typeof labels };

export default function SeoPlanPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params);
  const [base, setBase] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void resolveProjectOrg(projectId, async (org) => {
      const url = `/organizations/${org}/projects/${projectId}/seo-tasks`;
      return { url, tasks: await apiFetch<Task[]>(url) };
    })
      .then((result) => {
        if (active) {
          setBase(result.url);
          setTasks(result.tasks);
        }
      })
      .catch(() => {
        if (active) setError("Could not load the SEO plan.");
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  async function save(taskId?: string, status?: Task["status"] | "ARCHIVED") {
    if (!base || pending || (!taskId && !title.trim())) return;
    setPending(true);
    setError("");
    try {
      if (taskId && status) {
        await apiFetch(`${base}/${taskId}`, { method: "PATCH", body: { status } });
      } else {
        await apiFetch(base, {
          method: "POST",
          body: { title: title.trim(), dueDate: dueDate || undefined },
        });
        setTitle("");
        setDueDate("");
      }
      setTasks(await apiFetch<Task[]>(base));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save this task.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">SEO plan</h1>
      <Card>
        <CardHeader>
          <CardTitle>Project tasks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <div className="grow">
              <Label htmlFor="task-title">Task</Label>
              <Input
                id="task-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={180}
                required
              />
            </div>
            <div>
              <Label htmlFor="task-due">Due date</Label>
              <Input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>
            <Button type="submit" disabled={!base || pending || !title.trim()}>
              Add task
            </Button>
          </form>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {!base && !error && <p role="status">Loading tasks…</p>}
          {base && !tasks.length && <p className="text-sm text-steel-400">No active tasks.</p>}
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li
                className="flex flex-wrap items-center gap-3 rounded border border-forge-800 p-3"
                key={task.id}
              >
                <div className="min-w-0 grow">
                  <p className="break-words">{task.title}</p>
                  {task.dueDate && (
                    <time className="text-sm text-steel-400" dateTime={task.dueDate.slice(0, 10)}>
                      {task.dueDate.slice(0, 10)}
                    </time>
                  )}
                </div>
                <select
                  aria-label={`Status of ${task.title}`}
                  className="command-site-picker"
                  value={task.status}
                  disabled={pending}
                  onChange={(event) => void save(task.id, event.target.value as Task["status"])}
                >
                  {Object.entries(labels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
                {task.status === "DONE" && (
                  <Button
                    variant="secondary"
                    disabled={pending}
                    onClick={() => void save(task.id, "ARCHIVED")}
                  >
                    Archive
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
