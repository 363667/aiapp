// 测试GGUF模型接入功能
const { ggufModelService } = require('./src/services/index');

async function testGGUFModel() {
  try {
    console.log('开始测试GGUF模型接入功能...');
    
    // 初始化GGUF模型服务
    console.log('1. 初始化GGUF模型服务...');
    const initResult = await ggufModelService.initialize();
    console.log('GGUF模型服务初始化结果:', initResult);
    
    // 获取运行时状态
    console.log('\n2. 获取运行时状态...');
    const runtimeStatus = ggufModelService.getRuntimeStatus();
    console.log('运行时状态:', runtimeStatus);
    
    // 测试模拟模型路径
    const modelPath = 'test-model.gguf';
    
    // 测试运行模型
    console.log('\n3. 测试运行GGUF模型...');
    try {
      const result = await ggufModelService.runModel(modelPath, '你好，我是GGUF模型测试', {
        nThreads: 4,
        nCtx: 2048,
        quantization: 'int8',
      });
      console.log('模型运行结果:', result);
    } catch (error) {
      console.log('模型运行出错（预期行为，因为模型文件不存在）:', error.message);
    }
    
    // 获取已加载模型列表
    console.log('\n4. 获取已加载模型列表...');
    const loadedModels = ggufModelService.getLoadedModels();
    console.log('已加载模型数量:', loadedModels.length);
    console.log('已加载模型:', loadedModels);
    
    // 获取内存使用情况
    console.log('\n5. 获取内存使用情况...');
    const memoryUsage = ggufModelService.getMemoryUsage();
    console.log('内存使用情况:', memoryUsage.toFixed(2), 'MB');
    
    // 清理资源
    console.log('\n6. 清理GGUF模型服务资源...');
    await ggufModelService.cleanup();
    console.log('资源清理完成');
    
    console.log('\nGGUF模型接入功能测试完成！');
  } catch (error) {
    console.error('测试GGUF模型接入功能失败:', error);
  }
}

// 运行测试
testGGUFModel();
