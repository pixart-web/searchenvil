"use client";

import Link from "next/link";
import { use, useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@searchanvil/ui";
import {
  modules,
  platformComponents,
  stages,
  type Availability,
  type Stage,
} from "@/lib/platform-catalog";

const availability: Record<
  Availability,
  { label: string; tone: "success" | "warning" | "neutral" }
> = {
  available: { label: "Available", tone: "success" },
  partial: { label: "Partial coverage", tone: "warning" },
  planned: { label: "Planned", tone: "neutral" },
};

export default function ModulesPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params);
  const base = `/app/projects/${projectId}`;
  const [view, setView] = useState<"modules" | "components">("modules");
  const [stage, setStage] = useState<Stage | "all">("all");
  const [status, setStatus] = useState<Availability | "all">("all");
  const [query, setQuery] = useState("");

  const stageInfo = stages.find((item) => item.id === stage);
  const search = query.trim().toLowerCase();
  const matches = (entry: {
    status: Availability;
    name: string;
    summary: string;
    reference?: string;
  }) =>
    (status === "all" || entry.status === status) &&
    `${entry.name} ${entry.summary} ${entry.reference ?? ""}`.toLowerCase().includes(search);
  const functional = modules.filter(
    (entry) => matches(entry) && (stage === "all" || entry.stages.includes(stage)),
  );
  const components = platformComponents.filter(matches);
  const visible = view === "modules" ? functional : components;
  const total = view === "modules" ? modules.length : platformComponents.length;

  return (
    <div className="min-w-0 space-y-5">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold">SearchAnvil Platform</h1>
        <p className="text-sm text-steel-400">
          Find a capability or choose a stage of the optimisation cycle.
        </p>
      </header>
      <section aria-label="Optimisation cycle" className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {stages.map((item) => (
            <Button
              key={item.id}
              variant={view === "modules" && stage === item.id ? "primary" : "secondary"}
              aria-pressed={view === "modules" && stage === item.id}
              onClick={() => {
                setView("modules");
                setStage(item.id);
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>
        {view === "modules" && stageInfo && (
          <p className="text-sm text-steel-400">{stageInfo.description}</p>
        )}
      </section>
      <div className="flex flex-wrap gap-2" aria-label="Platform catalogue">
        <Button
          variant={view === "modules" ? "primary" : "secondary"}
          aria-pressed={view === "modules"}
          onClick={() => {
            setView("modules");
            setStage("all");
          }}
        >
          Functional modules
        </Button>
        <Button
          variant={view === "components" ? "primary" : "secondary"}
          aria-pressed={view === "components"}
          onClick={() => setView("components")}
        >
          Platform components
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label htmlFor="catalog-search">Search catalogue</Label>
          <Input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="catalog-status">Coverage</Label>
          <select
            id="catalog-status"
            className="command-site-picker block"
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
          >
            <option value="all">All coverage levels</option>
            {Object.entries(availability).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <p role="status" className="pb-2 text-sm text-steel-400">
          {visible.length} of {total} {view === "modules" ? "modules" : "components"}
        </p>
      </div>
      {visible.length === 0 && (
        <p className="text-sm text-steel-400">No entries match the current filters.</p>
      )}
      <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {visible.map((entry) => {
          const state = availability[entry.status];
          const reference = entry.reference;
          return (
            <Card key={entry.name}>
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <CardTitle>{entry.name}</CardTitle>
                  <Badge tone={state.tone}>{state.label}</Badge>
                </div>
                {reference && <p className="text-xs text-steel-400">Reference · {reference}</p>}
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-steel-400">{entry.summary}</p>
                {entry.tools && (
                  <ul className="flex flex-wrap gap-x-4 gap-y-2">
                    {entry.tools.map((item) => (
                      <li key={item.route}>
                        <Link
                          className="text-sm text-ember-300 hover:underline"
                          href={item.route ? `${base}/${item.route}` : base}
                        >
                          {item.label} →
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
