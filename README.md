# Ngwg Search

Ngwg Search is an optional plugin that writes a versioned JSON search index after deployment. It does not include a user interface; themes fetch the index and provide the UI.

## Enable

```yaml
plugins:
  search:
    url: https://github.com/Ngwgers/Ngwg-ext-search
    option:
      indexPath: search-index.json
      contentLength: 2000
```

The output is `ngwg-ext-search-v1` JSON under `public_dir`. `indexPath` defaults to `search-index.json`; `contentLength` defaults to 2000 Unicode code points. Only published, visible posts are indexed. The plugin rejects absolute paths, traversal, and output paths escaping `public_dir`.

## License

[GPL-3.0](LICENSE)
