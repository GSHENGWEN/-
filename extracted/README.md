# 华东报价系统

## 运行方式

### 方式1：使用本地服务器（推荐）

1. 安装Node.js
2. 安装Live Server：
   ```bash
   npm install -g live-server
   ```
3. 在项目目录下运行：
   ```bash
   live-server
   ```
4. 浏览器会自动打开 `http://localhost:8080`

### 方式2：使用VS Code Live Server扩展

1. 在VS Code中安装"Live Server"扩展
2. 右键点击HTML文件，选择"Open with Live Server"

### 方式3：使用打包后的应用程序

直接运行打包后的exe文件，无需额外配置。

## 为什么直接打开HTML文件不工作？

直接双击HTML文件会使用 `file://` 协议，浏览器出于安全考虑会限制以下功能：

- FileReader API（文件读取）
- localStorage（本地存储）
- 某些JavaScript API

## 故障排除

如果页面无法加载：

1. 确保使用本地服务器而不是直接打开文件
2. 检查浏览器控制台是否有错误信息
3. 确保文件格式为Excel(.xlsx)或CSV
4. 如果仍有问题，请使用打包后的应用程序版本

