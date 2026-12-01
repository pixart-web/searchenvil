"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, FieldError, Input, Label, Spinner } from "@searchanvil/ui";
import { apiFetch, ApiError } from "@/lib/api-client";
import { deriveDefaultName } from "@/lib/derive-project-name";
import type { CurrentUser, Organization, Project, Site } from "@/lib/types";

type LoadState = "loading" | "ready" | "unauthenticated";

export default function OnboardingPage(): React.ReactElement | null {
  const router = useRouter();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const organization = organizations.find((item) => item.id === organizationId);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [crawlError, setCrawlError] = useState<string>();
  const [error, setError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdSite, setCreatedSite] = useState<{ project: Project; site: Site } | undefined>();

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      try {
        await apiFetch<CurrentUser>("/auth/me");
        const orgs = await apiFetch<Organization[]>("/organizations");
        if (!cancelled) {
          setOrganizations(orgs);
          setOrganizationId(orgs[0]?.id ?? "");
          setLoadState("ready");
        }
      } catch {
        if (!cancelled) {
          setLoadState("unauthenticated");
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (loadState === "unauthenticated") {
      router.push("/login");
    }
  }, [loadState, router]);

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!organization) {
      return;
    }
    setError(undefined);
    setIsSubmitting(true);
    try {
      const projectName = deriveDefaultName(websiteUrl) || "My Website";
      const project = await apiFetch<Project>(`/organizations/${organization.id}/projects`, {
        method: "POST",
        body: { name: projectName },
      });
      const site = await apiFetch<Site>(
        `/organizations/${organization.id}/projects/${project.id}/sites`,
        { method: "POST", body: { displayName: projectName, rootUrl: websiteUrl } },
      );
      // Fire the first crawl right away — "Run first audit" is the whole
      // point of onboarding (section 21). If this fails, the project/site
      // still exist and a crawl can be started later from the project page.
      await apiFetch(
        `/organizations/${organization.id}/projects/${project.id}/sites/${site.id}/crawls`,
        { method: "POST", body: {} },
      ).catch((error: unknown) => {
        setCrawlError(
          error instanceof ApiError ? error.message : "The first crawl could not be queued.",
        );
      });
      setCreatedSite({ project, site });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loadState === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Spinner />
      </main>
    );
  }

  if (loadState === "unauthenticated") {
    return null;
  }

  if (createdSite) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 py-8 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember-400">
              SearchAnvil
            </p>
            <h1 className="text-xl font-semibold text-steel-100">
              {createdSite.project.name} is ready.
            </h1>
            {crawlError ? (
              <p role="alert" className="text-sm text-danger">
                {crawlError}
              </p>
            ) : (
              <p className="text-sm text-steel-400">
                The first crawl for {createdSite.site.rootUrl} is queued. Search Health and Forge
                Priorities will appear once the audit finishes.
              </p>
            )}
            <Button onClick={() => router.push(`/app/projects/${createdSite.project.id}`)}>
              View project
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-ember-400">SearchAnvil</p>
        <h1 className="mt-1 text-2xl font-semibold text-steel-100">Welcome to SearchAnvil.</h1>
        <p className="mt-2 text-sm text-steel-400">
          Let&apos;s find out what&apos;s holding your website back.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4 text-left" noValidate>
            {organizations.length > 1 && (
              <div>
                <Label htmlFor="workspace">Workspace</Label>
                <select id="workspace" className="command-site-picker block w-full" value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}>
                  {organizations.map((org) => <option value={org.id} key={org.id}>{org.name}</option>)}
                </select>
              </div>
            )}
          <div>
            <Label htmlFor="websiteUrl">Website URL</Label>
            <Input
              id="websiteUrl"
              type="url"
              placeholder="https://example.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              required
            />
          </div>
          <FieldError>{error}</FieldError>
          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            Forge my first audit
          </Button>
        </form>
      </div>
    </main>
  );
}
