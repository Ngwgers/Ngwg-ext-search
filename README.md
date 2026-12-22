# Ngwg-ext-search

Optional Ngwg plugin that writes a compact JSON search index after deployment. It has no npm runtime dependencies and does not provide a search UI; a theme can fetch the generated index and implement its own interface.

## Enable

Declare the plugin in `ngwg.yaml`:

```yaml
plugins:
  search:
    url: ./plugins/ngwg-ext-search
    option:
      indexPath: search-index.v1.json
      contentLength: 2000
```

The plugin is optional and generates the index when it is loaded. `indexPath` is relative to the configured `public_dir`, defaults to `search-index.v1.json`, and must stay inside that output directory. Nested paths are supported. `contentLength` caps each item's plain-text content by Unicode code points; it defaults to 2000 and is clamped to 0–20000.

The helper publishes `site.extra.search.schema` and `site.extra.search.indexPath` for templates. The URL value starts with `/` and uses forward slashes.

## Index contract

The UTF-8 JSON object has this shape:

```json
{
  "schema": "ngwg-ext-search-v1",
  "version": 1,
  "items": [
    {
      "url": "/posts/hello/",
      "title": "Hello",
      "date": "2026-01-01",
      "description": "A short summary",
      "content": "Plain text from the article body",
      "tags": ["notes"],
      "categories": ["journal"]
    }
  ]
}
```

Only `site.posts` are indexed, in Core order. Hidden posts are absent. HTML tags, comments, script/style blocks and common HTML entities are cleaned from text fields. Content truncation never splits a Unicode surrogate pair.

The output file is created exclusively; an existing file at the configured path is treated as a conflict. The plugin rejects absolute paths, lexical traversal and parent symlinks that resolve outside `public_dir`.

## License

[GNU General Public License v3.0 (GPL-3.0)](LICENSE).
