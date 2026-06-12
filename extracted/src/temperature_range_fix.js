// 温度范围匹配修复函数
function isTemperatureRangeMatch(demandSpec, priceSpec) {
    // 提取温度范围模式：支持 0-200℃, 0~360°C, -10 to 100℃ 等格式
    const tempPattern = /(-?\d+(?:\.\d+)?)\s*[-~]\s*(-?\d+(?:\.\d+)?)\s*°?[Cc]/;
    
    const demandMatch = demandSpec.match(tempPattern);
    const priceMatch = priceSpec.match(tempPattern);
    
    // 如果都不是温度范围格式，返回 null 表示不适用
    if (!demandMatch || !priceMatch) {
        return null;
    }
    
    const demandMin = parseFloat(demandMatch[1]);
    const demandMax = parseFloat(demandMatch[2]);
    const priceMin = parseFloat(priceMatch[1]);
    const priceMax = parseFloat(priceMatch[2]);
    
    // 完全匹配：最小值和最大值都相等
    if (demandMin === priceMin && demandMax === priceMax) {
        return true;
    }
    
    // 不匹配：任何范围不同都不应该匹配
    return false;
}

// 改进的规格匹配函数
function performDetailedSpecMatchFixed(demandItem, priceItem, demandSpec, priceSpec) {
    const result = {
        isApplicable: false,
        productType: null,
        requiredSpecs: [],
        demandSpecs: [],
        priceSpecs: [],
        finalResult: false,
        score: 0
    };
    
    // 首先检查是否是温度范围
    const tempMatchResult = isTemperatureRangeMatch(demandSpec, priceSpec);
    if (tempMatchResult !== null) {
        result.isApplicable = true;
        result.finalResult = tempMatchResult;
        result.score = tempMatchResult ? 100 : 0;
        return result;
    }
    
    // 如果不是温度范围，使用原有的匹配逻辑
    // ... (原有逻辑保持不变)
    
    return result;
}