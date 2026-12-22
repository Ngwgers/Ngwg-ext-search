# Plugin structure

`src/index.ts` implements a single optional helper unit. The helper's `afterDeploy` hook serializes only `env.site.posts` into a versioned `ngwg-ext-search-v1` JSON artifact under `env.publicDir`; it never reads or publishes hidden posts. A single `ngwg-option-v1` unit supplies the relative output path and per-entry content character limit. The writer validates both lexical and real filesystem containment before creating an output file.
