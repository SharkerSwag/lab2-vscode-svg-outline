# SVG Lab Explorer and Outline

在 VSCode 的 Explorer 中以 `[]` 标记文件类型是文件的 `.svg` URI。用文本编辑器打开 SVG 时，原生 Outline 按 XML 嵌套关系显示节点，带 id 的元素显示 `标签#id`。点击节点跳到源码。编辑导致 XML 暂时不完整时返回空大纲，修复后重新生成。

## 运行

1. 在本目录执行 `npm ci` 和 `npm run build`。
2. 使用 VSCode 打开本目录。执行 `code --extensionDevelopmentPath="<本目录>" "<本目录>/examples"` 启动扩展开发宿主。
3. 观察 Explorer 中 `diagram.svg` 的徽标。与 `notes.txt` 和 `folder.svg/` 比较。
4. 用 **Open With… → Text Editor** 打开 `diagram.svg`。打开 Explorer 下的 Outline，选择 `rect#start`。

`npm test` 检查解析和范围。`npm run test:host` 在 VSCode 1.100.3 中验证注册、标记、层级和编辑更新。设置 `SVG_LAB_CAPTURE_DIR` 可同时验证点击定位并把两张截图写入指定目录。

## 接口和设计模式

VSCode 控制 Explorer、文本编辑器、大纲的刷新和点击跳转。扩展激活时向宿主分别注册 `FileDecorationProvider` 和 `DocumentSymbolProvider`，并把注册句柄放入 subscriptions。宿主根据 URI 或当前编辑文档调用提供者，扩展返回界面数据。

- **装饰。** Explorer 行仍由宿主生成，提供者只以 URI 为依据附加徽标。经典 Decorator 通常让包装对象和原对象实现同一个接口，并把原对象保存在内部以转发调用。本扩展实现的是 VSCode 的装饰提供者接口，宿主将结果合成在 Explorer 行上。
- **适配。** `SvgSymbolProvider` 组合 `SvgOutline`，把 XML 节点、UTF-16 偏移量和嵌套关系转换成 VSCode 的 `DocumentSymbol`、`Range` 及 children。`SvgBadge` 将编辑器 URI 和文件系统类型适配到 `FileDecoration`。
- **Phase 1 复用。** 复用了树遍历和 XML 输入处理的经验。CLI 模型会补 id、拒绝不支持的图形，并规范化文档，适合作为编辑领域模型。大纲需要保留原始标签、无 id 元素和准确文本范围，因此解析层改用按位置发事件的 SAX 解析，保留所有合法 XML 层级。
