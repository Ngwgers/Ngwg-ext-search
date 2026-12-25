import * as path from "node:path";
import { mkdir, realpath, writeFile } from "node:fs/promises";

const SCHEMA = "ngwg-ext-search-v1" as const;
const VERSION = 1 as const;
const DEFAULT_INDEX_PATH = "search-index.json";
const DEFAULT_CONTENT_LENGTH = 2000;
const MAX_CONTENT_LENGTH = 20000;

type SearchPost = {
  url?: unknown;
  html?: unknown;
  body?: unknown;
  excerptHtml?: unknown;
  meta?: Record<string, unknown>;
};

export type SearchItem = {
  url: string;
  title: string;
  date: string;
  description: string;
  content: string;
  tags: string[];
  categories: string[];
  language: string;
};

export type SearchIndex = {
  schema: typeof SCHEMA;
  version: typeof VERSION;
  generatedAt: string;
  items: SearchItem[];
};

function htmlText(value: unknown): string {
  return String(value ?? "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, body: string) => {
      if (body[0] === "#") {
        const numeric = body[1]?.toLowerCase() === "x"
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10);
        return Number.isFinite(numeric) && numeric > 0 && numeric <= 0x10ffff
          ? String.fromCodePoint(numeric)
          : " ";
      }
      const named: Record<string, string> = {
        amp: "&",
        lt: "<",
        gt: ">",
        quot: '"',
        apos: "'",
        nbsp: " ",
      };
      return named[body.toLowerCase()] ?? " ";
    })
    .replace(/\s+/gu, " ")
    .trim();
}

function truncateCodePoints(value: string, max: number): string {
  if (max <= 0) return "";
  return Array.from(value).slice(0, max).join("");
}

export function normalizeContentLength(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_CONTENT_LENGTH;
  return Math.max(0, Math.min(MAX_CONTENT_LENGTH, Math.floor(value)));
}

function stringList(value: unknown): string[] {
  const items = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,，]/)
      : [];
  return items.map((item) => htmlText(item)).filter(Boolean);
}

function dateString(value: unknown): string {
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString().slice(0, 10);
  return htmlText(value);
}

function languageTag(value: unknown): string {
  if (typeof value !== "string") return "";
  const parts = value.trim().split(/[.@]/, 1)[0].replace(/-/g, "_").split("_").filter(Boolean);
  if (parts.length === 0 || !/^[a-z]+$/i.test(parts[0])) return "";
  if (parts.length === 1) return parts[0].toLowerCase();
  if (!/^[a-z0-9]+$/i.test(parts[1])) return parts[0].toLowerCase();
  return `${parts[0].toLowerCase()}_${parts[1].toUpperCase()}`;
}

export function buildSearchIndex(
  posts: SearchPost[],
  contentLength: unknown = DEFAULT_CONTENT_LENGTH,
  defaultLanguage?: unknown,
  indexHidden = false,
): SearchIndex {
  const limit = normalizeContentLength(contentLength);
  const generatedAt = new Date();
  const seenUrls = new Set<string>();
  const items: SearchItem[] = [];
  for (const post of posts) {
    const meta = post?.meta ?? {};
    if ((!indexHidden && meta.hidden) || meta.draft === true) continue;
    if (meta.publish_at !== undefined && meta.publish_at !== null && meta.publish_at !== "") {
      const publishAt = meta.publish_at instanceof Date
        ? meta.publish_at.getTime()
        : new Date(meta.publish_at as string | number).getTime();
      if (!Number.isFinite(publishAt) || publishAt > generatedAt.getTime()) continue;
    }
    const content = htmlText(post?.html ?? post?.body ?? "");
    const summary = htmlText(meta.description ?? post?.excerptHtml ?? post?.html ?? post?.body ?? "");
    const url = htmlText(post?.url);
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    items.push({
      url,
      title: htmlText(meta.title ?? meta.slug ?? ""),
      date: dateString(meta.date),
      description: summary,
      content: truncateCodePoints(content, limit),
      tags: stringList(meta.tags),
      categories: stringList(meta.categories ?? meta.category),
      language: languageTag(meta.lang) || languageTag(meta.language) || languageTag(defaultLanguage),
    });
  }
  return { schema: SCHEMA, version: VERSION, generatedAt: generatedAt.toISOString(), items };
}

function isWithin(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel));
}

export async function resolveIndexPath(publicDir: string, configuredPath: unknown): Promise<string> {
  const relative = configuredPath === undefined ? DEFAULT_INDEX_PATH : configuredPath;
  if (typeof relative !== "string" || !relative.trim() || path.isAbsolute(relative) || relative.includes("\\")) {
    throw new Error("search indexPath must be a non-empty relative path inside public_dir");
  }
  const root = path.resolve(publicDir);
  const output = path.resolve(root, relative);
  if (!isWithin(root, output) || output === root) {
    throw new Error(`search indexPath escapes public_dir: ${relative}`);
  }
  await mkdir(root, { recursive: true });
  const rootReal = await realpath(root);
  const parentParts = path.relative(root, path.dirname(output)).split(path.sep).filter(Boolean);
  let current = rootReal;
  for (const part of parentParts) {
    current = path.join(current, part);
    try {
      await mkdir(current);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    const resolved = await realpath(current).catch(() => null);
    if (!resolved || !isWithin(rootReal, resolved)) {
      throw new Error(`search indexPath resolves outside public_dir: ${relative}`);
    }
  }
  return output;
}

export async function writeSearchIndex(publicDir: string, configuredPath: unknown, index: SearchIndex): Promise<string> {
  const output = await resolveIndexPath(publicDir, configuredPath);
  await writeFile(output, `${JSON.stringify(index)}\n`, { encoding: "utf8", flag: "wx" });
  return output;
}

const helper = {
  name: "search-index",
  version: "1.0.0",
  helpers: {},
  buildData(ctx: any) {
    const configured = ctx?.options?.self?.indexPath;
    const indexPath = typeof configured === "string" && configured.trim()
      ? `/${path.posix.normalize(configured.replace(/\\/g, "/")).replace(/^\/+/, "")}`
      : `/${DEFAULT_INDEX_PATH}`;
    return {
      search: {
        schema: SCHEMA,
        indexPath,
      },
    };
  },
  async afterDeploy(ctx: any, env: any) {
    const options = ctx?.options?.self ?? {};
    const indexPath = typeof options.indexPath === "string" ? options.indexPath : DEFAULT_INDEX_PATH;
    const contentLength = normalizeContentLength(options.contentLength);
    const index = buildSearchIndex(
      [
        ...(env.site?.posts ?? []),
        ...(options.index_hidden === true ? env.site?.hiddenPosts ?? [] : []),
        ...(env.site?.pages ?? []),
      ],
      contentLength,
      env.language ?? env.theme?.config?.default_language,
      options.index_hidden === true,
    );
    const output = await writeSearchIndex(env.publicDir, indexPath, index);
    ctx?.log?.debug?.(`write ${output}`);
  },
};

const options = {
  name: "search-index-options",
  version: "1.0.0",
  public: ["indexPath", "contentLength", "index_hidden"],
  private: [],
  readShared: false,
};

export default { helpers: [helper], options: [options] };
