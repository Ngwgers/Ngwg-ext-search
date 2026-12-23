# Ngwg-ext-search

可选的 Ngwg 插件，在部署后生成版本化 JSON 搜索索引。插件没有 npm 运行时依赖，也不提供搜索界面；主题读取索引并实现界面。

## 启用

在 `ngwg.yaml` 中声明：

```yaml
plugins:
  search:
    url: https://github.com/Ngwgers/Ngwg-ext-search
    option:
      indexPath: search-index.json
      contentLength: 2000
```

输出文件是 `public_dir` 下的 `ngwg-ext-search-v1` JSON。`indexPath` 默认为 `search-index.json`，必须是位于输出目录内的相对路径；支持嵌套路径。`contentLength` 限制每项纯文本内容的 Unicode 码点数量，默认 2000，范围为 0–20000。

helper 会发布 `site.extra.search.schema` 和 `site.extra.search.indexPath`，后者以 `/` 开头并使用正斜杠。

## 索引契约

UTF-8 JSON 对象结构如下：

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
      "description": "摘要",
      "content": "文章正文纯文本",
      "tags": ["笔记"],
      "categories": ["日志"],
      "language": "zh_CN"
    }
  ]
}
```

索引只包含已发布文章，并按 Core 顺序排列；URL 重复时保留第一项。隐藏、草稿和未来发布时间的文章不进入索引，即使 Core 以预览模式构建。`generatedAt` 是 UTC RFC 3339 时间。HTML 标签、注释、脚本/样式块和常见实体会从文本字段中清除；截断不会拆分 Unicode 代理项。

输出文件使用独占创建，目标已存在时视为冲突。绝对路径、路径穿越和解析后越出 `public_dir` 的父级符号链接都会被拒绝。

## 许可

[GPL-3.0](LICENSE)
