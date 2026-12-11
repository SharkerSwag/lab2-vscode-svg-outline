# 设计说明

## 需求与验收

| 需求 | 设计 | 验证 |
| --- | --- | --- |
| 只标记 SVG 文件 | URI 后缀筛选后，使用 `workspace.fs.stat` 区分文件和目录 | 开发宿主检查 SVG、普通文件和 `folder.svg/` |
| 原生大纲 | 将 SAX 元素映射为 `DocumentSymbol`，并保留名称选择范围 | 验证嵌套、无 ID、大小写后缀和真实点击定位 |
| 编辑时更新 | VSCode 每次向提供者传入当前文本 | 宿主验证合法编辑、非完整 XML 和恢复 |
| 可独立交付 | TypeScript 编译后用 VSCE 打包，只分发运行代码与依赖 | `npm ci`、宿主测试和 VSIX 构建均从仓库根运行 |

## 模块划分

```mermaid
flowchart LR
    Host["VSCode Explorer / Outline"] --> Activation["扩展注册"]
    Activation --> Badge["SvgBadge"]
    Activation --> Provider["SvgSymbolProvider"]
    Badge --> Stat["workspace.fs.stat"]
    Provider --> Parse["SvgOutline"]
    Parse --> Sax["SAX XML 解析器"]
    Provider --> Symbols["DocumentSymbol 与 Range"]
```

宿主管理界面和生命周期。入口把两个注册句柄交给 VSCode 释放。`SvgBadge` 根据文件类型返回可选的装饰结果，并处理查询期间文件消失或取消。`SvgSymbolProvider` 负责从 AST 到 VSCode 符号的适配，`SvgOutline` 不依赖 VSCode。

## 取舍

- **装饰在宿主合成。** 扩展通过提供者附加徽标。经典 Decorator 让包装对象持有同接口对象并转发调用，这里宿主保留界面行和渲染职责。没有新建独立的文件树。
- **解析层与展示层分开。** 保留源文档中的元素顺序、标签拼写和 UTF-16 范围。Phase 1 的 SVG 模型会补 ID 且限制图形类型，适合编辑领域规则。大纲面对源文本，沿用树遍历方式，另用 SAX 保留源位置。
- **不完整 XML 给出空结果。** 解析依赖完整树及闭合范围，部分树容易产生不准确的跳转。已接受规范 SVG 命名空间和无命名空间的 `<svg>`，拒绝错误命名空间及未绑定前缀。
- **隔离宿主测试。** 测试把示例复制到临时工作区。常规测试只启动开发宿主，截图模式才使用临时调试端口，结束时清理测试数据。

[样例文件](../examples/) · [正常定位截图](images/vscode-svg-outline.png) · [不完整 XML](images/vscode-svg-incomplete.png)

另在本地验证了一份约 42 KB 的真实 SVG，解析得到 401 个大纲节点，最大深度 6。逐节点核对标签位置和父子范围，均通过。在内存中删除闭合标签后，大纲清空，恢复源文本后重建同一棵树。VSIX 也在隔离的官方 VSCode 安装目录中通过了安装验证。公开测试使用仓库自带样例及独立构造的 XML。
