/**
 * 服务端渲染的 JSON-LD。
 *
 * 数据来自受控目录，但工具名/分类名仍可能包含 `<`。直接拼进
 * `dangerouslySetInnerHTML` 时，一个 `</script>` 就能提前结束脚本标签 —
 * 这里统一把 `<` 转成 Unicode 转义，JSON 语义不变，标签不会被截断。
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
