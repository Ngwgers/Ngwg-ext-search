# Ngwg-ext-search

Optional Ngwg plugin that writes a compact JSON search index after deployment. It has no npm runtime dependencies and does not provide a search UI; a theme can fetch the generated index and implement its own interface.

## Enable

Declare the plugin in `ngwg.yaml`:

```yaml
plugins:
  search:
    url: ./plugins/ngwg-ext-search
    option:
      indexPath: search-index.json
      contentLength: 2000
```

The plugin is optional and generates the index when it is loaded. `indexPath` is relative to the configured `public_dir`, defaults to `search-index.json`, and must stay inside that output directory. Nested paths are supported. `contentLength` caps each item's plain-text content by Unicode code points; it defaults to 2000 and is clamped to 0–20000.

The helper publishes `site.extra.search.schema` and `site.extra.search.indexPath` for templates. The URL value starts with `/` and uses forward slashes.

## Index contract

The UTF-8 JSON object has this shape:

```json
{
  "schema": "ngwg-ext-search-v1",
  "version": 1,
  "generatedAt": "2026-01-02T03:04:05.000Z",
  "items": [
    {
      "url": "/posts/hello/",
      "title": "Hello",
      "date": "2026-01-01",
      "description": "A short summary",
      "content": "Plain text from the article body",
      "tags": ["notes"],
      "categories": ["journal"],
      "language": "en_US"
    }
  ]
}
```

Only published posts are indexed, in Core order. Entries are deduplicated by URL; the first post wins. Hidden, draft, and future-scheduled posts are absent, including when a preview build includes drafts in Core site data. `generatedAt` is the UTC generation time in RFC 3339 form. `language` is selected from the post's `lang`, then `language`, then the deployment language or theme default, and normalized to `lang_REGION` when a region is present. HTML tags, comments, script/style blocks and common HTML entities are cleaned from text fields. Content truncation never splits a Unicode surrogate pair.

The output file is created exclusively; an existing file at the configured path is treated as a conflict. The plugin rejects absolute paths, lexical traversal and parent symlinks that resolve outside `public_dir`.

## License

[GNU General Public License v3.0 (GPL-3.0)](LICENSE).

## License

[GNU General Public License v3.0 (GPL-3.0)](LICENSE).
