const maxBytes = 2_000_000;
const maxLines = 100_000;

function domainEntry(raw: string): string {
  const domain = new URL("https://" + raw).hostname;
  if (
    !raw ||
    /[\s/:?#@%\\]/.test(raw) ||
    domain.length > 253 ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(
      domain,
    ) ||
    /^\d+(?:\.\d+)+$/.test(domain)
  )
    throw new Error("Use a domain without a path or protocol.");
  return "domain:" + domain;
}

export function disavowFile(input: string): { text: string; entries: number } {
  const lines = input.split(/\r?\n|\r/);
  if (lines.length > maxLines || new TextEncoder().encode(input).length > maxBytes) {
    throw new Error("The disavow list exceeds the file limits.");
  }
  const output: string[] = [];
  const seen = new Set<string>();
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      output.push(line);
      continue;
    }
    try {
      let entry: string;
      if (/^domain:/i.test(line)) entry = domainEntry(line.slice(7));
      else {
        const url = new URL(line);
        if (
          !/^https?:\/\//i.test(line) ||
          url.username ||
          url.password ||
          /[\s\\]/.test(line) ||
          url.href.length > 2048
        )
          throw new Error();
        url.hash = "";
        entry = url.href;
      }
      if (!seen.has(entry)) {
        output.push(entry);
        seen.add(entry);
      }
    } catch {
      throw new Error(`Line ${index + 1} needs an HTTP(S) URL or a domain: entry.`);
    }
  }
  if (!seen.size) throw new Error("Enter at least one URL or domain.");
  const text = output.join("\n") + "\n";
  if (new TextEncoder().encode(text).length > maxBytes)
    throw new Error("The exported file exceeds 2 MB.");
  return { text, entries: seen.size };
}
