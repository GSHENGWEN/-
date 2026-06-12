const { app, BrowserWindow, Menu, dialog, shell, ipcMain, Tray, nativeImage } = require('electron');
const path = require('path');
const LicenseManager = require('./src/license-manager');

// 兼容性与稳定性增强
app.disableHardwareAcceleration();
app.setAppUserModelId('com.hedong.pricing.system.enterprise');

process.on('uncaughtException', (e) => console.error('uncaughtException', e));
process.on('unhandledRejection', (e) => console.error('unhandledRejection', e));

// 保持对窗口对象的全局引用
let mainWindow;
let licenseWindow;
let licenseManager;
let tray;

// 系统托盘图标
function createTray() {
    // 创建托盘图标
    const iconPath = path.join(__dirname, 'assets/icon_32x32.ico');
    const icon = nativeImage.createFromPath(iconPath);
    
    tray = new Tray(icon);
            tray.setToolTip('华东办公 - 企业版');
    
    // 托盘菜单
    const contextMenu = Menu.buildFromTemplate([
        {
            label: '显示主窗口',
            click: () => {
                if (mainWindow) {
                    mainWindow.show();
                    mainWindow.focus();
                }
            }
        },
        {
            label: '最小化到托盘',
            click: () => {
                if (mainWindow) {
                    mainWindow.hide();
                }
            }
        },
        { type: 'separator' },
        {
            label: '退出程序',
            click: () => {
                app.isQuiting = true;
                app.quit();
            }
        }
    ]);
    
    tray.setContextMenu(contextMenu);
    
    // 点击托盘图标显示主窗口
    tray.on('click', () => {
        if (mainWindow) {
            if (mainWindow.isVisible()) {
                mainWindow.hide();
            } else {
                mainWindow.show();
                mainWindow.focus();
            }
        }
    });
}

// 初始化许可证管理器
licenseManager = new LicenseManager();

function createLicenseWindow() {
    licenseWindow = new BrowserWindow({
        width: 600,
        height: 800,
        minWidth: 500,
        minHeight: 600,
        resizable: true,
        modal: true,
        parent: mainWindow,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        },
        show: false,
        title: '软件激活 - 华东办公'
    });

    const licenseHTML = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>软件激活</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Microsoft YaHei', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
        }

        .license-container {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 20px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1), 0 0 0 1px rgba(255,255,255,0.2);
            width: 90%;
            max-width: 480px;
            animation: slideIn 0.5s ease-out;
        }

        @keyframes slideIn {
            from {
                opacity: 0;
                transform: translateY(-30px) scale(0.95);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }

        .header {
            text-align: center;
            margin-bottom: 35px;
        }

        .header .icon {
            font-size: 3rem;
            margin-bottom: 15px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }

        .header h1 {
            color: #2c3e50;
            font-size: 1.8rem;
            margin-bottom: 8px;
            font-weight: 600;
        }

        .header p {
            color: #7f8c8d;
            font-size: 1rem;
            opacity: 0.8;
        }

        .form-group {
            margin-bottom: 25px;
        }

        .form-group label {
            display: block;
            margin-bottom: 12px;
            font-weight: 600;
            color: #2c3e50;
            font-size: 1rem;
        }

        .form-group textarea {
            width: 100%;
            padding: 16px;
            border: 2px solid #e1e8ed;
            border-radius: 12px;
            font-size: 14px;
            font-family: 'Courier New', monospace;
            resize: vertical;
            min-height: 100px;
            background: #f8f9fa;
            transition: all 0.3s ease;
            line-height: 1.5;
        }

        .form-group textarea:focus {
            border-color: #667eea;
            background: white;
            outline: none;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
            transform: translateY(-1px);
        }

        .form-group textarea::placeholder {
            color: #95a5a6;
            font-style: italic;
        }

        .btn {
            width: 100%;
            padding: 16px 24px;
            border: none;
            border-radius: 12px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
        }

        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
        }

        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
            background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
        }

        .btn-primary:active {
            transform: translateY(0);
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
        }

        .btn-secondary {
            background: linear-gradient(135deg, #95a5a6 0%, #7f8c8d 100%);
            color: white;
            margin-top: 15px;
            box-shadow: 0 4px 15px rgba(149, 165, 166, 0.3);
        }

        .btn-secondary:hover {
            background: linear-gradient(135deg, #7f8c8d 0%, #6c7b7d 100%);
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(149, 165, 166, 0.4);
        }

        .btn-trial {
            background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
            color: white;
            margin-top: 15px;
            box-shadow: 0 4px 15px rgba(243, 156, 18, 0.3);
        }

        .btn-trial:hover {
            background: linear-gradient(135deg, #e67e22 0%, #d35400 100%);
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(243, 156, 18, 0.4);
        }

        .status {
            margin-top: 20px;
            padding: 16px;
            border-radius: 12px;
            text-align: center;
            font-size: 14px;
            font-weight: 500;
            animation: fadeIn 0.3s ease-out;
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .status.success {
            background: linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%);
            color: #155724;
            border: 1px solid #c3e6cb;
            box-shadow: 0 4px 12px rgba(21, 87, 36, 0.1);
        }

        .status.error {
            background: linear-gradient(135deg, #f8d7da 0%, #f5c6cb 100%);
            color: #721c24;
            border: 1px solid #f5c6cb;
            box-shadow: 0 4px 12px rgba(114, 28, 36, 0.1);
        }

        .status.loading {
            background: linear-gradient(135deg, #d1ecf1 0%, #bee5eb 100%);
            color: #0c5460;
            border: 1px solid #bee5eb;
            box-shadow: 0 4px 12px rgba(12, 84, 96, 0.1);
        }

        .machine-info {
            background: rgba(248, 249, 250, 0.8);
            backdrop-filter: blur(10px);
            border-radius: 16px;
            padding: 20px;
            margin-top: 25px;
            border: 1px solid rgba(255, 255, 255, 0.2);
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
        }

        .machine-info h3 {
            color: #2c3e50;
            font-size: 1.1rem;
            margin-bottom: 15px;
            text-align: center;
            font-weight: 600;
        }

        .fingerprint-container {
            position: relative;
        }

        .fingerprint-display {
            background: #2c3e50;
            color: #ecf0f1;
            padding: 16px;
            border-radius: 12px;
            font-family: 'Courier New', monospace;
            font-size: 13px;
            word-break: break-all;
            line-height: 1.6;
            margin-bottom: 15px;
            border: 2px solid #34495e;
        }

        .copy-btn {
            width: 100%;
            padding: 12px;
            background: linear-gradient(135deg, #27ae60 0%, #219653 100%);
            color: white;
            border: none;
            border-radius: 10px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(39, 174, 96, 0.3);
        }

        .copy-btn:hover {
            background: linear-gradient(135deg, #219653 0%, #1e8449 100%);
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(39, 174, 96, 0.4);
        }

        .copy-btn.copied {
            background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
            box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
        }
    </style>
</head>
<body>
    <div class="license-container">
        <div class="header">
            <div class="icon">🔐</div>
            <h1>软件激活</h1>
                            <p>华东办公</p>
        </div>

        <form id="licenseForm">
            <div class="form-group">
                <label for="licenseKey">许可证密钥</label>
                <textarea id="licenseKey" placeholder="请输入您的许可证密钥..." required></textarea>
            </div>

            <button type="submit" class="btn btn-primary">🚀 激活软件</button>
            <button type="button" class="btn btn-trial" onclick="startTrial()">⏰ 试用版 (功能受限)</button>
        </form>

        <div id="status"></div>

        <div class="machine-info">
            <h3>🔑 机器指纹</h3>
            <div class="fingerprint-container">
                <div id="machineFingerprint" class="fingerprint-display">正在获取机器指纹...</div>
                <button type="button" class="copy-btn" onclick="copyFingerprint()">
                    📋 复制机器指纹
                </button>
            </div>
        </div>
    </div>

    <script>
        const { ipcRenderer } = require('electron');
        
        // 获取设备指纹
        let machineFingerprint = '';
        
        document.addEventListener('DOMContentLoaded', async () => {
            try {
                const info = await ipcRenderer.invoke('get-machine-info');
                machineFingerprint = info.fingerprint;
                const fingerprintDiv = document.getElementById('machineFingerprint');
                fingerprintDiv.textContent = info.fingerprint;
            } catch (error) {
                document.getElementById('machineFingerprint').textContent = '无法获取设备信息: ' + error.message;
            }
        });

        // 复制机器指纹功能
        function copyFingerprint() {
            const fingerprintDiv = document.getElementById('machineFingerprint');
            const textToCopy = fingerprintDiv.textContent;

            // 使用现代的 Clipboard API
            if (navigator.clipboard) {
                navigator.clipboard.writeText(textToCopy).then(() => {
                    showCopySuccess();
                }).catch(() => {
                    // 降级到传统方法
                    fallbackCopy(textToCopy);
                });
            } else {
                fallbackCopy(textToCopy);
            }
        }

        function fallbackCopy(text) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            showCopySuccess();
        }

        function showCopySuccess() {
            const btn = event.target;
            const originalText = btn.innerHTML;
            btn.innerHTML = '✅ 已复制!';
            btn.classList.add('copied');

            setTimeout(() => {
                btn.innerHTML = originalText;
                btn.classList.remove('copied');
            }, 2000);
        }

        // 试用版功能
        function startTrial() {
            showStatus('启动试用版...', 'loading');

            setTimeout(() => {
                showStatus('试用版已启动！导出功能将被禁用。', 'success');

                setTimeout(() => {
                    ipcRenderer.send('trial-activated');
                }, 2000);
            }, 1000);
        }
        
        document.getElementById('licenseForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const licenseKey = document.getElementById('licenseKey').value.trim();
            if (!licenseKey) {
                showStatus('请输入许可证密钥', 'error');
                return;
            }
            
            showStatus('正在验证许可证...', 'loading');
            
            try {
                const result = await ipcRenderer.invoke('validate-license', licenseKey);
                
                if (result.valid) {
                    showStatus(result.message || '许可证验证成功！', 'success');
                    
                    setTimeout(() => {
                        ipcRenderer.send('license-activated');
                    }, 2000);
                } else {
                    showStatus(result.reason || '许可证验证失败', 'error');
                }
            } catch (error) {
                showStatus('验证过程中发生错误: ' + error.message, 'error');
            }
        });
        
        function showStatus(message, type) {
            const statusDiv = document.getElementById('status');
            statusDiv.className = 'status ' + type;
            statusDiv.textContent = message;
            statusDiv.style.display = 'block';
        }
        
        // 监听键盘事件
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                ipcRenderer.send('close-license-window');
            }
        });
    </script>
</body>
</html>
    `;

    licenseWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(licenseHTML));
    
    licenseWindow.once('ready-to-show', () => {
        licenseWindow.show();
    });

    licenseWindow.on('closed', () => {
        licenseWindow = null;
    });
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 800,
        icon: path.join(__dirname, 'assets/icon_256x256.ico'),
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            enableRemoteModule: true,
            webSecurity: false,
            allowRunningInsecureContent: true
        },
        show: false,
        titleBarStyle: 'default',
        frame: true,
        resizable: true,
        maximizable: true,
        minimizable: true,
        closable: true,
        skipTaskbar: false
    });

            mainWindow.setTitle('华东办公 - 企业版');
    mainWindow.loadFile('Huadong Quote System.html');

    mainWindow.once('ready-to-show', () => {
        // 先显示主窗口（会被覆盖层遮挡）
        mainWindow.show();
        // 然后检查许可证状态
        checkLicenseAndShow();
    });

    // 处理窗口关闭事件 - 最小化到托盘而不是退出
    mainWindow.on('close', (event) => {
        if (!app.isQuiting) {
            event.preventDefault();
            mainWindow.hide();
            return false;
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // 处理外部链接
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    // 阻止导航到外部URL
    mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
        let parsedUrl;
        try {
            parsedUrl = new URL(navigationUrl);
        } catch (error) {
            event.preventDefault();
            return;
        }
        if (parsedUrl.protocol !== 'file:') {
            event.preventDefault();
        }
    });
}

async function checkLicenseAndShow() {
    try {
        const status = await licenseManager.checkLicenseStatus();

        if (status.status === 'not_activated' || status.status === 'invalid') {
            // 需要激活 - 只显示许可证窗口，主窗口保持隐藏
            createLicenseWindow();
        } else if (status.status === 'expiring_soon') {
            // 即将过期，显示警告但允许使用
            mainWindow.show();
            setTimeout(() => {
                dialog.showMessageBox(mainWindow, {
                    type: 'warning',
                    title: '许可证即将过期',
                    message: status.message,
                    detail: '请联系技术支持续期许可证。',
                    buttons: ['知道了']
                });
            }, 2000);
        } else {
            // 许可证有效 - 设置为正式版模式
            mainWindow.show();
            mainWindow.webContents.send('set-license-mode', 'full');

            // 在开发环境下显示开发者工具
            if (process.env.NODE_ENV === 'development') {
                mainWindow.webContents.openDevTools();
            }
        }
    } catch (error) {
        console.error('检查许可证状态失败:', error);
        createLicenseWindow();
    }
}

// 创建应用菜单
function readAppConfig() {
    const fs = require('fs');
    const configPath = path.join(app.getPath('userData'), 'config.json');
    if (!fs.existsSync(configPath)) {
        return {};
    }
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function writeAppConfig(config) {
    const fs = require('fs');
    const configPath = path.join(app.getPath('userData'), 'config.json');
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

function createMenu() {
    const appConfig = readAppConfig();
    const template = [
        {
            label: '文件',
            submenu: [
                {
                    label: '新建报价',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        mainWindow.webContents.send('reset-all-data');
                    }
                },
                { type: 'separator' },
                {
                    label: '导入价目表',
                    accelerator: 'CmdOrCtrl+O',
                    click: () => {
                        mainWindow.webContents.send('trigger-price-import');
                    }
                },
                {
                    label: '导入需求表',
                    accelerator: 'CmdOrCtrl+Shift+O',
                    click: () => {
                        mainWindow.webContents.send('trigger-demand-import');
                    }
                },
                { type: 'separator' },
                {
                    label: '历史记录',
                    click: () => {
                        mainWindow.webContents.send('show-history');
                    }
                },
                { type: 'separator' },
                {
                    label: '退出',
                    accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
                    click: () => {
                        app.isQuiting = true;
                        app.quit();
                    }
                }
            ]
        },
        {
            label: '编辑',
            submenu: [
                { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
                { label: '重做', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
                { type: 'separator' },
                { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
                { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
                { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
                { label: '全选', accelerator: 'CmdOrCtrl+A', role: 'selectall' }
            ]
        },
        {
            label: '视图',
            submenu: [
                { label: '重新加载', accelerator: 'CmdOrCtrl+R', role: 'reload' },
                { label: '强制重新加载', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
                { label: '开发者工具', accelerator: process.platform === 'darwin' ? 'Alt+Cmd+I' : 'Ctrl+Shift+I', role: 'toggleDevTools' },
                { type: 'separator' },
                {
                    label: '开发者模式',
                    accelerator: 'CmdOrCtrl+Shift+D',
                    click: () => {
                        mainWindow.webContents.send('toggle-developer-mode');
                    }
                },
                { type: 'separator' },
                { label: '实际大小', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
                { label: '放大', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
                { label: '缩小', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
                { type: 'separator' },
                { label: '全屏', accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', role: 'togglefullscreen' }
            ]
        },
        {
            label: '许可证',
            submenu: [
                {
                    label: '查看许可证信息',
                    click: async () => {
                        const status = await licenseManager.checkLicenseStatus();
                        if (status.licenseData) {
                            dialog.showMessageBox(mainWindow, {
                                type: 'info',
                                title: '许可证信息',
                                message: '华东办公 - 许可证信息',
                                detail: `客户: ${status.licenseData.customer}
公司: ${status.licenseData.company}
邮箱: ${status.licenseData.email}
版本: ${status.licenseData.version}
签发日期: ${new Date(status.licenseData.issueDate).toLocaleDateString('zh-CN')}
过期日期: ${new Date(status.licenseData.expiryDate).toLocaleDateString('zh-CN')}
功能: ${status.licenseData.features.join(', ')}
状态: ${status.message}`,
                                buttons: ['确定']
                            });
                        } else {
                            dialog.showMessageBox(mainWindow, {
                                type: 'warning',
                                title: '许可证信息',
                                message: '软件未激活',
                                detail: '请先激活软件以查看许可证信息。',
                                buttons: ['确定']
                            });
                        }
                    }
                },
                {
                    label: '重新激活',
                    click: () => {
                        createLicenseWindow();
                    }
                }
            ]
        },
        {
            label: '设置',
            submenu: [
                {
                    label: '保存路径设置',
                    click: async () => {
                        const result = await dialog.showOpenDialog(mainWindow, {
                            title: '选择默认保存路径',
                            properties: ['openDirectory'],
                            defaultPath: process.env.USERPROFILE || process.env.HOME
                        });
                        
                        if (!result.canceled && result.filePaths.length > 0) {
                            const selectedPath = result.filePaths[0];
                            
                            // 保存到本地存储
                            try {
                                const fs = require('fs');
                                const configPath = path.join(app.getPath('userData'), 'config.json');
                                let config = {};
                                
                                // 读取现有配置
                                if (fs.existsSync(configPath)) {
                                    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                                }
                                
                                // 更新保存路径
                                config.savePath = selectedPath;
                                fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
                                
                                // 通知渲染进程更新设置
                                mainWindow.webContents.send('update-save-path', selectedPath);
                                
                                dialog.showMessageBox(mainWindow, {
                                    type: 'info',
                                    title: '设置已保存',
                                    message: '默认保存路径已更新',
                                    detail: `新的保存路径: ${selectedPath}`,
                                    buttons: ['确定']
                                });
                            } catch (error) {
                                dialog.showMessageBox(mainWindow, {
                                    type: 'error',
                                    title: '保存失败',
                                    message: '无法保存设置',
                                    detail: error.message,
                                    buttons: ['确定']
                                });
                            }
                        }
                    }
                },
                {
                    label: '需求表打开路径',
                    click: async () => {
                        const fs = require('fs');
                        const configPath = path.join(app.getPath('userData'), 'config.json');
                        let config = {};
                        if (fs.existsSync(configPath)) {
                            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                        }
                        
                        const result = await dialog.showOpenDialog(mainWindow, {
                            title: '选择需求表默认打开路径',
                            properties: ['openDirectory'],
                            defaultPath: config.demandOpenPath || process.env.USERPROFILE || process.env.HOME
                        });
                        
                        if (!result.canceled && result.filePaths.length > 0) {
                            config.demandOpenPath = result.filePaths[0];
                            fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
                            dialog.showMessageBox(mainWindow, {
                                type: 'info',
                                title: '设置已保存',
                                message: '需求表打开路径已更新',
                                detail: `新路径: ${result.filePaths[0]}`,
                                buttons: ['确定']
                            });
                        }
                    }
                },
                {
                    label: '价目表打开路径',
                    click: async () => {
                        const fs = require('fs');
                        const configPath = path.join(app.getPath('userData'), 'config.json');
                        let config = {};
                        if (fs.existsSync(configPath)) {
                            config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                        }
                        
                        const result = await dialog.showOpenDialog(mainWindow, {
                            title: '选择价目表默认打开路径',
                            properties: ['openDirectory'],
                            defaultPath: config.priceOpenPath || process.env.USERPROFILE || process.env.HOME
                        });
                        
                        if (!result.canceled && result.filePaths.length > 0) {
                            config.priceOpenPath = result.filePaths[0];
                            fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
                            dialog.showMessageBox(mainWindow, {
                                type: 'info',
                                title: '设置已保存',
                                message: '价目表打开路径已更新',
                                detail: `新路径: ${result.filePaths[0]}`,
                                buttons: ['确定']
                            });
                        }
                    }
                },
                { type: 'separator' },
                {
                    label: '\u9ed8\u8ba4\u5f00\u542f\u88f8\u4ef7',
                    type: 'checkbox',
                    checked: appConfig.defaultNetPriceEnabled === true || appConfig.defaultNetPriceEnabled === 'true',
                    click: (menuItem) => {
                        const config = readAppConfig();
                        config.defaultNetPriceEnabled = menuItem.checked;
                        writeAppConfig(config);
                        if (mainWindow) {
                            mainWindow.webContents.send('set-default-net-price-enabled', menuItem.checked);
                        }
                    }
                },
                { type: 'separator' },
                {
                    label: '查看当前设置',
                    click: async () => {
                        try {
                            const fs = require('fs');
                            const configPath = path.join(app.getPath('userData'), 'config.json');
                            let config = {};
                            
                            if (fs.existsSync(configPath)) {
                                config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
                            }
                            
                            const currentPath = config.savePath || '未设置（使用系统默认路径）';
                            const demandPath = config.demandOpenPath || '未设置';
                            const pricePath = config.priceOpenPath || '未设置';
                            const fontSize = config.fontSize || '中';
                            const theme = config.theme || '浅色主题';
                            
                            dialog.showMessageBox(mainWindow, {
                                type: 'info',
                                title: '当前设置',
                                message: '系统设置信息',
                                detail: `默认保存路径: ${currentPath}
需求表打开路径: ${demandPath}
价目表打开路径: ${pricePath}
字体大小: ${fontSize}
主题: ${theme}`,
                                buttons: ['确定']
                            });
                        } catch (error) {
                            dialog.showMessageBox(mainWindow, {
                                type: 'error',
                                title: '读取失败',
                                message: '无法读取设置',
                                detail: error.message,
                                buttons: ['确定']
                            });
                        }
                    }
                },
                {
                    label: '显示设置',
                    submenu: [
                        {
                            label: '字体大小',
                            submenu: [
                                { 
                                    label: '小', 
                                    type: 'radio',
                                    click: () => {
                                        mainWindow.webContents.send('set-font-size', 'small');
                                    }
                                },
                                { 
                                    label: '中', 
                                    type: 'radio', 
                                    checked: true,
                                    click: () => {
                                        mainWindow.webContents.send('set-font-size', 'medium');
                                    }
                                },
                                { 
                                    label: '大', 
                                    type: 'radio',
                                    click: () => {
                                        mainWindow.webContents.send('set-font-size', 'large');
                                    }
                                }
                            ]
                        },
                        {
                            label: '主题',
                            submenu: [
                                { 
                                    label: '浅色主题', 
                                    type: 'radio', 
                                    checked: true,
                                    click: () => {
                                        mainWindow.webContents.send('set-theme', 'light');
                                    }
                                },
                                { 
                                    label: '深色主题', 
                                    type: 'radio',
                                    click: () => {
                                        mainWindow.webContents.send('set-theme', 'dark');
                                    }
                                }
                            ]
                        }
                    ]
                },
                {
                    label: '重置设置',
                    click: async () => {
                        const result = await dialog.showMessageBox(mainWindow, {
                            type: 'question',
                            title: '确认重置',
                            message: '确定要重置所有设置吗？',
                            detail: '这将删除所有自定义设置，恢复默认配置。',
                            buttons: ['确定', '取消'],
                            defaultId: 1
                        });
                        
                        if (result.response === 0) {
                            try {
                                const fs = require('fs');
                                const configPath = path.join(app.getPath('userData'), 'config.json');
                                
                                if (fs.existsSync(configPath)) {
                                    fs.unlinkSync(configPath);
                                }
                                
                                // 通知渲染进程重置设置
                                mainWindow.webContents.send('reset-save-path');
                                mainWindow.webContents.send('reset-display-settings');
                                
                                dialog.showMessageBox(mainWindow, {
                                    type: 'info',
                                    title: '重置完成',
                                    message: '设置已重置为默认值',
                                    buttons: ['确定']
                                });
                            } catch (error) {
                                dialog.showMessageBox(mainWindow, {
                                    type: 'error',
                                    title: '重置失败',
                                    message: '无法重置设置',
                                    detail: error.message,
                                    buttons: ['确定']
                                });
                            }
                        }
                    }
                }
            ]
        },
        {
            label: '工具',
            submenu: [
                {
                    label: '数据统计',
                    click: () => {
                        mainWindow.webContents.send('show-statistics');
                    }
                },
                {
                    label: '重复项检查',
                    click: () => {
                        mainWindow.webContents.send('check-duplicates');
                    }
                },
                {
                    label: '数据清理',
                    click: () => {
                        mainWindow.webContents.send('clean-data');
                    }
                },
                { type: 'separator' },
                {
                    label: '导入模板下载',
                    submenu: [
                        {
                            label: '价目表模板',
                            click: () => {
                                mainWindow.webContents.send('download-price-template');
                            }
                        },
                        {
                            label: '需求表模板',
                            click: () => {
                                mainWindow.webContents.send('download-demand-template');
                            }
                        }
                    ]
                }
            ]
        },
        {
            label: '窗口',
            submenu: [
                { label: '最小化', accelerator: 'CmdOrCtrl+M', role: 'minimize' },
                { label: '关闭', accelerator: 'CmdOrCtrl+W', role: 'close' }
            ]
        },
        {
            label: '帮助',
            submenu: [
                {
                    label: '用户手册',
                    click: () => {
                        try {
                            console.log('正在打开用户手册...');
                            
                            // 获取图标路径
                            const iconPath = path.join(__dirname, 'assets/icon_32x32.ico');
                            const icon = nativeImage.createFromPath(iconPath);
                            
                            // 打开完整的用户手册HTML文件
                            let userManualWindow = new BrowserWindow({
                                width: 1200,
                                height: 800,
                                title: '华东报价系统 - 用户手册',
                                icon: icon,
                                webPreferences: {
                                    nodeIntegration: false,
                                    contextIsolation: true,
                                    webSecurity: false
                                },
                                show: false
                            });
                            
                            // 加载用户手册文件
                            const userManualPath = path.join(__dirname, '用户手册.html');
                            console.log('用户手册路径:', userManualPath);
                            userManualWindow.loadFile(userManualPath);
                            
                            // 显示窗口
                            userManualWindow.once('ready-to-show', () => {
                                userManualWindow.show();
                                console.log('用户手册窗口已显示');
                            });
                            
                            // 设置窗口关闭时的清理
                            userManualWindow.on('closed', () => {
                                userManualWindow = null;
                                console.log('用户手册窗口已关闭');
                            });
                            
                            // 添加错误处理
                            userManualWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
                                console.error('用户手册加载失败:', errorCode, errorDescription);
                                dialog.showErrorBox('加载失败', `无法加载用户手册: ${errorDescription}`);
                            });
                            
                            // 添加加载成功处理
                            userManualWindow.webContents.on('did-finish-load', () => {
                                console.log('用户手册加载完成');
                            });
                            
                        } catch (error) {
                            console.error('打开用户手册时出错:', error);
                            dialog.showErrorBox('错误', `打开用户手册时出错: ${error.message}`);
                        }
                    }
                },
                {
                    label: '常见问题',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '常见问题',
                            message: 'FAQ - 常见问题解答',
                            detail: `【错误信息解释】

问题：处理工作表时出错: header.toLowerCase is not a function
原因：需求表表头没有货物名称等必需字段
解决：确保需求表包含"货物名称"、"技术参数"、"单位"等字段

问题：无法识别表头行
原因：Excel文件格式不规范或表头行被合并
解决：检查Excel文件，确保表头行完整且未被合并

问题：读取文件时出错
原因：文件损坏或格式不支持
解决：重新保存Excel文件为.xlsx格式

问题：工作表选择器不显示
原因：Excel文件只有一个工作表
解决：这是正常现象，系统会自动处理单工作表文件

【使用问题】

Q: 为什么有些项目显示"部分匹配"？
A: 技术参数不完全一致，但相似度较高。

Q: 如何提高匹配精度？
A: 确保价目表和需求表的技术参数格式一致。

Q: 导出文件失败怎么办？
A: 请确保文件没有被其他程序占用，尝试使用不同的文件名。

Q: 如何设置默认保存路径？
A: 在"设置"菜单中选择"保存路径设置"。

Q: 历史记录在哪里查看？
A: 在"文件"菜单中选择"历史记录"。

Q: 如何清空所有数据重新开始？
A: 在"文件"菜单中选择"新建报价"。`,
                            buttons: ['确定']
                        });
                    }
                },
                {
                    label: '快捷键说明',
                    accelerator: 'F1',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '快捷键说明',
                            message: '系统快捷键列表',
                            detail: `文件操作:
Ctrl+N - 新建报价
Ctrl+O - 导入价目表
Ctrl+Shift+O - 导入需求表
Ctrl+F - 搜索
Ctrl+Q - 退出程序

编辑操作:
Ctrl+Z - 撤销
Ctrl+Y - 重做
Ctrl+X - 剪切
Ctrl+C - 复制
Ctrl+V - 粘贴
Ctrl+A - 全选

视图操作:
Ctrl+R - 重新加载
Ctrl+Shift+R - 强制重新加载
Ctrl+Shift+I - 开发者工具
Ctrl+0 - 实际大小
Ctrl++ - 放大
Ctrl+- - 缩小
F11 - 全屏

帮助:
F1 - 快捷键说明`,
                            buttons: ['确定']
                        });
                    }
                },
                { type: 'separator' },
                {
                    label: '检查更新',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '检查更新',
                            message: '当前版本信息',
                            detail: `当前版本: 企业版 v4.1

本次更新说明:
1. 新增重要规格机制：重要规格会高亮标记，并参与普通匹配评分权重。
2. 打孔器新增件数重要规格：支持四件/4件/四支/4支、七件/7件/七支/7支，件和支按同一件数比较。
3. 优化规格分段：小数点不作为分段符，修复钢直尺等参数粘连导致的分段问题。
4. 调试信息升级：文本标准化与分段显示全部价目表候选，并按左价目表、右需求表展示。
5. 优化弹窗交互：调试弹窗支持点击框外关闭，B区搜索弹窗拖选文字时不再误关闭。

已是最新版本。

如需更新，请联系技术支持。`,
                            buttons: ['确定']
                        });
                    }
                },
                {
                    label: '反馈问题',
                    click: () => {
                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '反馈问题',
                            message: '问题反馈',
                            detail: `如遇到问题，请通过以下方式反馈：

1. 记录错误信息
2. 描述操作步骤
3. 提供相关文件

联系方式：
邮箱：gshengwen@163.com

感谢您的反馈！`,
                            buttons: ['确定']
                        });
                    }
                },
                { type: 'separator' },
                {
                    label: '关于',
                    click: async () => {
                        const status = await licenseManager.checkLicenseStatus();

                        // 构建版权信息
                        let copyrightInfo = '\n\n版权所有人：耿圣雯';
                        let licenseInfo = '';

                        if (status.licenseData && status.licenseData.company) {
                            copyrightInfo += `\n授权单位：${status.licenseData.company}`;
                            licenseInfo = `

许可证信息:
客户: ${status.licenseData.customer}
公司: ${status.licenseData.company}
过期日期: ${new Date(status.licenseData.expiryDate).toLocaleDateString('zh-CN')}`;
                        } else {
                            copyrightInfo += '\n授权单位：未授权';
                            licenseInfo = '\n\n软件未激活';
                        }

                        dialog.showMessageBox(mainWindow, {
                            type: 'info',
                            title: '关于',
                            message: '菏泽华东智能货物报价系统',
                            detail: `版本: 企业版 v4.1\n\n一个智能的Excel报价处理系统，支持多价目表匹配和智能报价生成。${copyrightInfo}${licenseInfo}`,
                            buttons: ['确定']
                        });
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

// IPC 事件处理
ipcMain.handle('get-machine-fingerprint', async () => {
    return await licenseManager.generateMachineFingerprint();
});

ipcMain.handle('get-machine-info', async () => {
    const fingerprint = await licenseManager.generateMachineFingerprint();
    const details = await licenseManager.getMachineDetails();
    return {
        fingerprint: fingerprint,
        details: details
    };
});

ipcMain.handle('validate-license', async (event, licenseKey) => {
    return await licenseManager.validateLicense(licenseKey);
});

// 处理页面请求许可证状态
ipcMain.on('request-license-status', async (event) => {
    try {
        const status = await licenseManager.checkLicenseStatus();

        if (status.status === 'active' || status.status === 'expiring_soon') {
            // 许可证有效，设置为正式版
            event.sender.send('set-license-mode', 'full');
        } else {
            // 许可证无效，设置为试用版或显示激活界面
            event.sender.send('set-license-mode', 'trial');
        }
    } catch (error) {
        console.error('检查许可证状态失败:', error);
        event.sender.send('set-license-mode', 'trial');
    }
});

ipcMain.on('license-activated', () => {
    if (licenseWindow) {
        licenseWindow.close();
    }
    if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
        // 更新窗口标题为正式版
        mainWindow.setTitle('华东办公 - 企业版');
        // 设置为正式版
        mainWindow.webContents.send('set-license-mode', 'full');
    }
});

ipcMain.on('trial-activated', () => {
    if (licenseWindow) {
        licenseWindow.close();
    }
    if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
        // 设置为试用版
        mainWindow.webContents.send('set-license-mode', 'trial');
    }
});

ipcMain.on('close-license-window', () => {
    if (licenseWindow) {
        licenseWindow.close();
    }
    // 强制退出应用
    app.isQuiting = true;
    app.exit(0);
});

// 添加文件保存对话框支持
ipcMain.handle('show-save-dialog', async (event, options) => {
    const result = await dialog.showSaveDialog(mainWindow, options);
    return result;
});

// 获取保存路径
ipcMain.handle('get-save-path', async (event) => {
    try {
        const fs = require('fs');
        const configPath = path.join(app.getPath('userData'), 'config.json');
        if (fs.existsSync(configPath)) {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            return config.savePath || '';
        }
        return '';
    } catch (error) {
        console.error('获取保存路径失败:', error);
        return '';
    }
});

// 获取需求表打开路径
ipcMain.handle('get-demand-open-path', async (event) => {
    try {
        const fs = require('fs');
        const configPath = path.join(app.getPath('userData'), 'config.json');
        if (fs.existsSync(configPath)) {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            return config.demandOpenPath || '';
        }
        return '';
    } catch (error) {
        console.error('获取需求表打开路径失败:', error);
        return '';
    }
});

// 获取价目表打开路径
ipcMain.handle('get-price-open-path', async (event) => {
    try {
        const fs = require('fs');
        const configPath = path.join(app.getPath('userData'), 'config.json');
        if (fs.existsSync(configPath)) {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            return config.priceOpenPath || '';
        }
        return '';
    } catch (error) {
        console.error('获取价目表打开路径失败:', error);
        return '';
    }
});

// 显示文件打开对话框
ipcMain.handle('show-open-dialog', async (event, options) => {
    const result = await dialog.showOpenDialog(mainWindow, options);
    return result;
});

// 添加文件写入支持
ipcMain.handle('write-file', async (event, filePath, data) => {
    const fs = require('fs');
    try {
        fs.writeFileSync(filePath, data, 'utf8');
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 添加打开文件支持
ipcMain.handle('open-file', async (event, filePath) => {
    try {
        await shell.openPath(filePath);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// 应用事件处理
app.whenReady().then(() => {
    createMainWindow();
    createMenu();
    createTray(); // 创建系统托盘

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createMainWindow();
        }
    });
});

// 注释掉这个重复的事件处理器，因为下面有更完整的处理
// app.on('window-all-closed', () => {
//     if (process.platform !== 'darwin') {
//         app.quit();
//     }
// });

// 防止多个实例
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    app.quit();
} else {
    app.on('second-instance', (event, commandLine, workingDirectory) => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
        }
    });
}

// 应用准备退出时的清理工作
app.on('before-quit', () => {
    app.isQuiting = true;
    // 清理托盘图标
    if (tray) {
        tray.destroy();
    }
    // 强制关闭所有窗口
    BrowserWindow.getAllWindows().forEach(window => {
        window.destroy();
    });
    console.log('应用即将退出...');
});

// 添加窗口全部关闭的处理
app.on('window-all-closed', () => {
    // 强制退出应用，不管是什么平台
    app.exit(0);
}); 
