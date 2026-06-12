const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { machineId } = require('node-machine-id');
const { v4: uuidv4 } = require('uuid');
const { app } = require('electron');

class LicenseManager {
    constructor() {
        this.secretKey = 'HEDONG_SMART_PRICING_SYSTEM_2024_SECRET_KEY';
        // 使用用户数据目录，这样在打包后也能正常工作
        const userDataPath = app ? app.getPath('userData') : path.join(__dirname, '../config');
        this.configDir = path.join(userDataPath, 'config');
        this.licenseFile = path.join(this.configDir, 'license.dat');
        this.algorithm = 'aes-256-cbc';
        
        // 确保配置目录存在
        if (!fs.existsSync(this.configDir)) {
            fs.mkdirSync(this.configDir, { recursive: true });
        }
    }

    // 生成机器指纹
    async generateMachineFingerprint() {
        try {
            const machineIdValue = await machineId();
            const os = require('os');
            
            const systemInfo = {
                machineId: machineIdValue,
                platform: os.platform(),
                arch: os.arch(),
                hostname: os.hostname(),
                cpus: os.cpus().length,
                totalmem: Math.floor(os.totalmem() / 1024 / 1024 / 1024) // GB
            };
            
            const fingerprint = crypto
                .createHash('sha256')
                .update(JSON.stringify(systemInfo))
                .digest('hex');
                
            return fingerprint;
        } catch (error) {
            console.error('生成机器指纹失败:', error);
            throw new Error('无法生成机器指纹');
        }
    }

    // 获取机器详细信息（用于显示给用户）
    async getMachineDetails() {
        try {
            const machineIdValue = await machineId();
            const os = require('os');
            
            const details = [
                `机器ID: ${machineIdValue}`,
                `操作系统: ${os.platform()} ${os.arch()}`,
                `主机名: ${os.hostname()}`,
                `CPU核心数: ${os.cpus().length}`,
                `总内存: ${Math.floor(os.totalmem() / 1024 / 1024 / 1024)} GB`,
                ``,
                `请将完整的机器指纹发送给软件提供商，`,
                `以获取专用于此设备的许可证密钥。`
            ].join('\\n');
            
            return details;
        } catch (error) {
            return '无法获取机器详细信息: ' + error.message;
        }
    }

    // 生成许可证密钥
    generateLicense(customerInfo) {
        const licenseData = {
            id: uuidv4(),
            customer: customerInfo.name,
            company: customerInfo.company,
            email: customerInfo.email,
            version: '3.7.0',
            issueDate: new Date().toISOString(),
            expiryDate: customerInfo.expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 默认1年
            features: customerInfo.features || ['basic', 'excel_export', 'multi_price_tables'],
            maxInstallations: customerInfo.maxInstallations || 1,
            machineFingerprint: customerInfo.machineFingerprint || null, // 支持预设机器指纹
            activationDate: customerInfo.machineFingerprint ? new Date().toISOString() : null // 如果有预设指纹，标记为已激活
        };

        // 生成签名
        const signature = this.signLicense(licenseData);
        licenseData.signature = signature;

        // 编码许可证
        const encodedLicense = this.encodeLicense(licenseData);
        
        return {
            licenseKey: encodedLicense,
            licenseData: licenseData
        };
    }

    // 签名许可证
    signLicense(licenseData) {
        // 创建用于签名的数据副本，排除signature字段
        const dataToSign = {
            id: licenseData.id,
            customer: licenseData.customer,
            company: licenseData.company,
            email: licenseData.email,
            version: licenseData.version,
            issueDate: licenseData.issueDate,
            expiryDate: licenseData.expiryDate,
            features: licenseData.features,
            maxInstallations: licenseData.maxInstallations,
            machineFingerprint: licenseData.machineFingerprint
        };
        
        const jsonString = JSON.stringify(dataToSign);
        
        // 使用简化的HMAC算法（与HTML版本保持一致）
        const combined = jsonString + this.secretKey;
        let hash = 0;
        for (let i = 0; i < combined.length; i++) {
            const char = combined.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(16);
    }

    // 编码许可证
    encodeLicense(licenseData) {
        const jsonData = JSON.stringify(licenseData);
        
        // 使用简单的XOR加密（与HTML版本保持一致）
        let encrypted = '';
        const key = this.secretKey;
        for (let i = 0; i < jsonData.length; i++) {
            const charCode = jsonData.charCodeAt(i) ^ key.charCodeAt(i % key.length);
            encrypted += String.fromCharCode(charCode);
        }
        
        const encoded = Buffer.from(encrypted, 'binary').toString('base64');
        
        // 添加格式化，使其看起来像许可证密钥
        const formatted = encoded.match(/.{1,4}/g).join('-');
        return `HEDONG-${formatted}`;
    }

    // 解码许可证
    decodeLicense(licenseKey) {
        try {
            // 移除前缀和格式化
            const cleanKey = licenseKey.replace('HEDONG-', '').replace(/-/g, '');
            
            // 解码base64
            const encrypted = Buffer.from(cleanKey, 'base64').toString('binary');
            
            // 使用XOR解密（与编码时相同的算法）
            let decrypted = '';
            const key = this.secretKey;
            for (let i = 0; i < encrypted.length; i++) {
                const charCode = encrypted.charCodeAt(i) ^ key.charCodeAt(i % key.length);
                decrypted += String.fromCharCode(charCode);
            }
            
            return JSON.parse(decrypted);
        } catch (error) {
            throw new Error('无效的许可证密钥');
        }
    }

    // 验证许可证
    async validateLicense(licenseKey) {
        try {
            const licenseData = this.decodeLicense(licenseKey);
            
            // 验证签名
            const originalSignature = licenseData.signature;
            delete licenseData.signature; // 临时移除signature字段
            const expectedSignature = this.signLicense(licenseData);
            licenseData.signature = originalSignature; // 恢复signature字段
            
            if (originalSignature !== expectedSignature) {
                return { valid: false, reason: '许可证签名无效' };
            }

            // 检查过期时间
            const now = new Date();
            const expiryDate = new Date(licenseData.expiryDate);
            if (now > expiryDate) {
                return { valid: false, reason: '许可证已过期' };
            }

            // 检查版本兼容性
            if (licenseData.version !== '3.7.0') {
                return { valid: false, reason: '许可证版本不匹配' };
            }

            // 生成当前机器指纹
            const currentFingerprint = await this.generateMachineFingerprint();

            // 检查机器指纹匹配
            if (!licenseData.machineFingerprint) {
                // 如果许可证未预设机器指纹，拒绝激活
                return { 
                    valid: false, 
                    reason: '此许可证需要预先绑定机器指纹。请联系软件提供商获取专用许可证。'
                };
            }

            if (licenseData.machineFingerprint !== currentFingerprint) {
                return { 
                    valid: false, 
                    reason: '许可证未授权在此设备上使用。此许可证专用于其他设备。'
                };
            }

            // 保存许可证信息到本地（用于后续快速验证）
            this.saveLicense(licenseData);

            return { 
                valid: true, 
                licenseData: licenseData,
                message: '许可证验证成功'
            };

        } catch (error) {
            return { valid: false, reason: error.message };
        }
    }

    // 保存许可证到本地
    saveLicense(licenseData) {
        try {
            // 确保配置目录存在
            if (!fs.existsSync(this.configDir)) {
                fs.mkdirSync(this.configDir, { recursive: true });
            }

            const encryptedData = this.encryptData(JSON.stringify(licenseData));
            fs.writeFileSync(this.licenseFile, encryptedData);
        } catch (error) {
            console.error('保存许可证失败:', error);
            throw new Error('无法保存许可证信息');
        }
    }

    // 从本地加载许可证
    loadLicense() {
        try {
            if (!fs.existsSync(this.licenseFile)) {
                return null;
            }
            
            const encryptedData = fs.readFileSync(this.licenseFile, 'utf8');
            const decryptedData = this.decryptData(encryptedData);
            return JSON.parse(decryptedData);
        } catch (error) {
            console.error('加载许可证失败:', error);
            return null;
        }
    }

    // 加密数据
    encryptData(data) {
        const iv = crypto.randomBytes(16);
        const key = crypto.scryptSync(this.secretKey, 'salt', 32);
        const cipher = crypto.createCipheriv(this.algorithm, key, iv);
        let encrypted = cipher.update(data, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        return iv.toString('hex') + ':' + encrypted;
    }

    // 解密数据
    decryptData(encryptedData) {
        const parts = encryptedData.split(':');
        const iv = Buffer.from(parts.shift(), 'hex');
        const encrypted = parts.join(':');
        const key = crypto.scryptSync(this.secretKey, 'salt', 32);
        const decipher = crypto.createDecipheriv(this.algorithm, key, iv);
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }

    // 检查许可证状态
    async checkLicenseStatus() {
        const savedLicense = this.loadLicense();
        if (!savedLicense) {
            return { status: 'not_activated', message: '软件未激活' };
        }

        const validation = await this.validateLicense(this.encodeLicense(savedLicense));
        if (!validation.valid) {
            return { status: 'invalid', message: validation.reason };
        }

        const daysUntilExpiry = Math.ceil(
            (new Date(savedLicense.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)
        );

        if (daysUntilExpiry <= 3) {
            return {
                status: 'expiring_soon',
                message: `许可证将在 ${daysUntilExpiry} 天后过期`,
                licenseData: savedLicense
            };
        }

        return { 
            status: 'active', 
            message: '许可证有效',
            licenseData: savedLicense
        };
    }

    // 删除本地许可证（用于重置）
    removeLicense() {
        try {
            if (fs.existsSync(this.licenseFile)) {
                fs.unlinkSync(this.licenseFile);
            }
        } catch (error) {
            console.error('删除许可证失败:', error);
        }
    }
}

module.exports = LicenseManager; 