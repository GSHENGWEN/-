const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 检查是否存在 ResourceHacker
function checkResourceHacker() {
    const possiblePaths = [
        'C:\\Program Files (x86)\\Resource Hacker\\ResourceHacker.exe',
        'C:\\Program Files\\Resource Hacker\\ResourceHacker.exe',
        path.join(process.env.LOCALAPPDATA, 'Resource Hacker', 'ResourceHacker.exe')
    ];
    
    for (const rhPath of possiblePaths) {
        if (fs.existsSync(rhPath)) {
            return rhPath;
        }
    }
    return null;
}

// 主函数
function main() {
    const distDir = path.join(__dirname, '..', 'dist');
    const iconPath = path.join(__dirname, '..', 'assets', 'icon_256x256.ico');
    
    // 查找生成的 exe 文件
    const exeFiles = fs.readdirSync(distDir).filter(f => f.endsWith('.exe'));
    
    if (exeFiles.length === 0) {
        console.log('未找到 exe 文件，请先运行 npm run build-win');
        return;
    }
    
    const rhPath = checkResourceHacker();
    
    if (!rhPath) {
        console.log('未找到 Resource Hacker，请手动安装：');
        console.log('下载地址：http://www.angusj.com/resourcehacker/');
        console.log('');
        console.log('或者使用以下命令通过 Chocolatey 安装：');
        console.log('choco install reshack');
        return;
    }
    
    console.log(`找到 Resource Hacker: ${rhPath}`);
    
    for (const exeFile of exeFiles) {
        const exePath = path.join(distDir, exeFile);
        console.log(`\n正在替换图标: ${exeFile}`);
        
        try {
            // 使用 Resource Hacker 替换图标
            const command = `"${rhPath}" -open "${exePath}" -save "${exePath}" -action addoverwrite -res "${iconPath}" -mask ICONGROUP,1,1033`;
            execSync(command, { stdio: 'inherit' });
            console.log(`✓ 图标替换成功: ${exeFile}`);
        } catch (error) {
            console.error(`✗ 图标替换失败: ${exeFile}`);
            console.error(error.message);
        }
    }
}

main();
