# SVG Outline for VS Code

高级软件课程 Lab2 的独立 VSCode 扩展。Explorer 给 SVG 文件显示 `[]`，打开 SVG 源码后，原生 Outline 按 XML 层级显示元素。选中 `rect#start` 可跳到其源码。打开示例可同时看到带 ID 的标签、没有 ID 的标签以及嵌套分组。

![VSCode 开发宿主中的 SVG 大纲与源码定位](docs/images/vscode-svg-outline.png)

[详细设计](docs/design.md) · [Explorer 文件标记](docs/images/vscode-svg-badge.png) · [未完成 XML 的大纲状态](docs/images/vscode-svg-incomplete.png)

## 安装和试用

需要 Node.js 24 和 VSCode 1.100 或更新版本。在仓库根目录执行：

```powershell
npm ci
npm run package:vsix
code --install-extension svg-lab-explorer-outline-0.1.0.vsix
code examples
```

在 Explorer 中比较 `diagram.svg`、`notes.txt` 和名为 `folder.svg` 的目录。用 **Open With… → Text Editor** 打开 `diagram.svg`，在 Outline 中点击 `rect#start`。编辑时如果 XML 暂时不完整，大纲清空，补全后自动恢复。

也可以用 `npm run build`，通过 `code --extensionDevelopmentPath="<此仓库路径>" "<此仓库路径>/examples"` 运行扩展开发宿主。

## 设计和验证

`SvgBadge` 实现文件装饰提供者。VSCode 调用它并把返回的徽标合成在界面上，类似 Decorator 的职责附加。经典 Decorator 会包装原对象并转发调用，这里的资源管理器行由宿主管理。扩展只读取 URI 和文件类型，因而文件名与内容不会改变。

`SvgSymbolProvider` 把 SAX 解析得到的节点、嵌套关系和 UTF-16 偏移转换为 VSCode 的 `DocumentSymbol` 和范围，属于 Adapter。它保留无 ID 的元素和源位置。Phase 1 CLI 的模型会补 ID、规范化属性并筛选图形，因此这里复用了树遍历思路，源文本由独立的解析器处理。

- `npm test` 运行解析和位置测试。
- `npm run test:host` 验证真实 VSCode 的装饰、大纲和编辑更新。指定 `SVG_LAB_CAPTURE_DIR` 时同时执行界面点击验证并生成三张截图。
- `npm run package:vsix` 构建可本地安装的扩展包。

课程项目的整体架构、CLI 和 DSH 项目见 [Lab2 导航](https://github.com/SharkerSwag/lab1-svg-editor)。
