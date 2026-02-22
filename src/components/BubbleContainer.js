import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// 模式类型定义
export const BubbleModes = {
  IDLE: 'idle', // 平时待机（粘人模式）
  GAMING: 'gaming', // 打游戏时（陪玩恋人）
  READING: 'reading', // 看书/看屏幕时（安静但粘人）
  WAKE_UP: 'wake_up', // 点它唤醒（超甜互动）
};

const BubbleContainer = ({ 
  size = 200, 
  position = { x: screenWidth / 2, y: screenHeight / 2 }, 
  onLoadModel, 
  initialMode = BubbleModes.IDLE 
}) => {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const bubbleRef = useRef(null);
  const modelRef = useRef(null);
  const controlsRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [modelSize, setModelSize] = useState(0.5);
  const [modelPath, setModelPath] = useState(null);
  const [bubbleScale, setBubbleScale] = useState({ x: 1, y: 1, z: 1 });
  const [currentMode, setCurrentMode] = useState(initialMode);
  const [animationState, setAnimationState] = useState({ 
    legSwing: 0, 
    handWave: 0, 
    headTilt: 0, 
    eyeMove: 0, 
    screenTap: 0, 
   撒娇: 0 
  });
  const [isWakingUp, setIsWakingUp] = useState(false);

  // 初始化3D场景
  useEffect(() => {
    if (!canvasRef.current) return;

    // 创建场景
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8f8f8);
    sceneRef.current = scene;

    // 创建相机
    const camera = new THREE.PerspectiveCamera(
      75,
      size / size,
      0.1,
      1000
    );
    camera.position.z = 5;
    cameraRef.current = camera;

    // 创建渲染器
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(size, size);
    renderer.setClearColor(0x000000, 0);
    canvasRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 添加轨道控制器
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 3;
    controls.maxDistance = 8;
    controlsRef.current = controls;

    // 添加光源
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    scene.add(directionalLight);

    // 创建气泡
    const bubbleGeometry = new THREE.SphereGeometry(2, 64, 64);
    const bubbleMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x87ceeb,
      transparent: true,
      opacity: 0.3,
      metalness: 0.1,
      roughness: 0.1,
      transmission: 0.9,
      thickness: 0.5,
      ior: 1.33,
    });
    const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
    scene.add(bubble);
    bubbleRef.current = bubble;

    // 动画循环
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      
      // 气泡轻微变形动画
      if (bubbleRef.current) {
        const time = Date.now() * 0.001;
        bubbleRef.current.scale.x = 1 + Math.sin(time * 0.5) * 0.02;
        bubbleRef.current.scale.y = 1 + Math.cos(time * 0.3) * 0.02;
        bubbleRef.current.scale.z = 1 + Math.sin(time * 0.7) * 0.02;
      }

      // 根据当前模式执行不同的动画
      const time = Date.now() * 0.001;
      switch (currentMode) {
        case BubbleModes.IDLE:
          // 平时待机（粘人模式）动画
          updateIdleAnimation(time);
          break;
        case BubbleModes.GAMING:
          // 打游戏时（陪玩恋人）动画
          updateGamingAnimation(time);
          break;
        case BubbleModes.READING:
          // 看书/看屏幕时（安静但粘人）动画
          updateReadingAnimation(time);
          break;
        case BubbleModes.WAKE_UP:
          // 点它唤醒（超甜互动）动画
          updateWakeUpAnimation(time);
          break;
      }
      
      renderer.render(scene, camera);
    };

    animate();

    // 清理函数
    return () => {
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
      if (canvasRef.current) {
        canvasRef.current.innerHTML = '';
      }
    };
  }, [currentMode, animationState]);

  // 更新平时待机（粘人模式）动画
  const updateIdleAnimation = (time) => {
    // 晃腿动画
    const legSwing = Math.sin(time * 1.5) * 0.1;
    
    // 挥手动画
    const handWave = Math.sin(time * 2) * 0.15;
    
    // 歪头动画
    const headTilt = Math.sin(time * 1) * 0.05;
    
    // 偷偷看你（眼睛移动）动画
    const eyeMove = Math.sin(time * 0.8) * 0.05;
    
    // 戳屏幕动画（随机触发）
    let screenTap = 0;
    if (Math.random() < 0.01) {
      screenTap = 0.1;
    }
    
    // 撒娇动画（随机触发）
    let 撒娇 = 0;
    if (Math.random() < 0.005) {
      撒娇 = 0.1;
    }
    
    setAnimationState({
      legSwing,
      handWave,
      headTilt,
      eyeMove,
      screenTap,
      撒娇
    });
    
    // 应用动画到模型
    if (modelRef.current) {
      // 晃腿
      if (modelRef.current.children[0]) {
        modelRef.current.children[0].rotation.x = legSwing;
      }
      
      // 挥手
      if (modelRef.current.children[1]) {
        modelRef.current.children[1].rotation.z = handWave;
      }
      
      // 歪头
      modelRef.current.rotation.z = headTilt;
      
      // 偷偷看你（眼睛移动）
      // 这里需要根据模型的具体结构来实现
      
      // 戳屏幕动画
      if (screenTap > 0) {
        modelRef.current.position.y += screenTap;
        setTimeout(() => {
          if (modelRef.current) {
            modelRef.current.position.y -= screenTap;
          }
        }, 200);
      }
      
      // 撒娇动画
      if (撒娇 > 0) {
        modelRef.current.scale.x += 撒娇 * 0.1;
        modelRef.current.scale.y += 撒娇 * 0.1;
        setTimeout(() => {
          if (modelRef.current) {
            modelRef.current.scale.x -= 撒娇 * 0.1;
            modelRef.current.scale.y -= 撒娇 * 0.1;
          }
        }, 300);
      }
    }
  };

  // 更新打游戏时（陪玩恋人）动画
  const updateGamingAnimation = (time) => {
    // 盘腿坐好动画
    const sittingPose = 0.5;
    
    // 双手捧手机动画
    const holdPhone = Math.sin(time * 0.5) * 0.05;
    
    // 打赢了会开心蹦跶动画（随机触发）
    let victoryJump = 0;
    if (Math.random() < 0.005) {
      victoryJump = 0.2;
    }
    
    // 打输了会委屈巴巴动画（随机触发）
    let defeatSad = 0;
    if (Math.random() < 0.003) {
      defeatSad = 0.1;
    }
    
    // 时不时抬头对你笑动画（随机触发）
    let lookUp = 0;
    if (Math.random() < 0.01) {
      lookUp = 0.1;
    }
    
    setAnimationState({
      sittingPose,
      holdPhone,
      victoryJump,
      defeatSad,
      lookUp
    });
    
    // 应用动画到模型
    if (modelRef.current) {
      // 盘腿坐好
      modelRef.current.rotation.x = sittingPose;
      
      // 双手捧手机
      if (modelRef.current.children[1] && modelRef.current.children[2]) {
        modelRef.current.children[1].rotation.x = holdPhone;
        modelRef.current.children[2].rotation.x = holdPhone;
      }
      
      // 打赢了会开心蹦跶
      if (victoryJump > 0) {
        modelRef.current.position.y += victoryJump;
        setTimeout(() => {
          if (modelRef.current) {
            modelRef.current.position.y -= victoryJump;
          }
        }, 300);
      }
      
      // 打输了会委屈巴巴
      if (defeatSad > 0) {
        modelRef.current.scale.y -= defeatSad * 0.05;
        setTimeout(() => {
          if (modelRef.current) {
            modelRef.current.scale.y += defeatSad * 0.05;
          }
        }, 500);
      }
      
      // 时不时抬头对你笑
      if (lookUp > 0) {
        modelRef.current.rotation.x -= lookUp;
        setTimeout(() => {
          if (modelRef.current) {
            modelRef.current.rotation.x += lookUp;
          }
        }, 400);
      }
    }
  };

  // 更新看书/看屏幕时（安静但粘人）动画
  const updateReadingAnimation = (time) => {
    // 捧着书/平板动画
    const holdBook = 0.3;
    
    // 坐姿乖乖动画
    const goodSitting = 0.2;
    
    // 眼睛总偷偷瞟你动画
    const偷偷瞟你 = Math.sin(time * 0.5) * 0.05;
    
    // 你看久了，它会轻轻靠过来，像在撒娇动画（随机触发）
    let leanIn = 0;
    if (Math.random() < 0.005) {
      leanIn = 0.1;
    }
    
    setAnimationState({
      holdBook,
      goodSitting,
      偷偷瞟你,
      leanIn
    });
    
    // 应用动画到模型
    if (modelRef.current) {
      // 捧着书/平板
      modelRef.current.rotation.x = holdBook;
      
      // 坐姿乖乖
      modelRef.current.rotation.z = goodSitting;
      
      // 眼睛总偷偷瞟你
      modelRef.current.rotation.y = 偷偷瞟你;
      
      // 你看久了，它会轻轻靠过来，像在撒娇
      if (leanIn > 0) {
        modelRef.current.position.z -= leanIn;
        setTimeout(() => {
          if (modelRef.current) {
            modelRef.current.position.z += leanIn;
          }
        }, 500);
      }
    }
  };

  // 更新点它唤醒（超甜互动）动画
  const updateWakeUpAnimation = (time) => {
    // 立刻眼睛发亮动画
    const eyeSparkle = 1;
    
    // 蹦一下、晃一晃动画
    const jump = Math.sin(time * 2) * 0.2;
    
    // 晃一晃动画
    const shake = Math.sin(time * 3) * 0.1;
    
    // 语气甜甜、软软、粘粘的（通过动画表现）
    const sweetMood = Math.sin(time * 1) * 0.05;
    
    setAnimationState({
      eyeSparkle,
      jump,
      shake,
      sweetMood
    });
    
    // 应用动画到模型
    if (modelRef.current) {
      // 蹦一下
      modelRef.current.position.y = jump;
      
      // 晃一晃
      modelRef.current.rotation.z = shake;
      
      // 语气甜甜、软软、粘粘的
      modelRef.current.scale.x = 1 + sweetMood;
      modelRef.current.scale.y = 1 + sweetMood;
    }
    
    // 3秒后自动切换回平时待机模式
    if (isWakingUp) {
      setTimeout(() => {
        setCurrentMode(BubbleModes.IDLE);
        setIsWakingUp(false);
      }, 3000);
    }
  };

  // 加载3D模型
  const loadModel = async (uri) => {
    if (!sceneRef.current) return;

    setIsLoading(true);
    
    try {
      // 移除旧模型
      if (modelRef.current) {
        sceneRef.current.remove(modelRef.current);
        modelRef.current = null;
      }

      // 加载新模型
      const loader = new GLTFLoader();
      const model = await new Promise((resolve, reject) => {
        loader.load(
          uri,
          (gltf) => resolve(gltf.scene),
          undefined,
          (error) => reject(error)
        );
      });

      // 调整模型大小和位置
      model.scale.set(modelSize, modelSize, modelSize);
      model.position.set(0, 0, 0);
      
      // 添加模型到场景
      sceneRef.current.add(model);
      modelRef.current = model;
      
      // 触发回调
      if (onLoadModel) {
        onLoadModel(uri);
      }
      
      setModelPath(uri);
      Alert.alert('成功', '3D模型加载成功！');
    } catch (error) {
      console.error('加载3D模型失败:', error);
      Alert.alert('错误', '加载3D模型失败，请尝试其他文件。');
    } finally {
      setIsLoading(false);
    }
  };

  // 从本地文件选择3D模型
  const pickModelFromLocal = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['model/gltf-binary', 'model/glb', 'model/gltf+json'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      await loadModel(file.uri);
    } catch (error) {
      console.error('选择文件失败:', error);
      Alert.alert('错误', '选择文件失败，请重试。');
    }
  };

  // 下载3D模型
  const downloadModel = async (modelUrl, modelName) => {
    try {
      setIsLoading(true);
      
      const downloadPath = `${FileSystem.cacheDirectory}${modelName}.glb`;
      const { uri } = await FileSystem.downloadAsync(modelUrl, downloadPath);
      
      await loadModel(uri);
    } catch (error) {
      console.error('下载模型失败:', error);
      Alert.alert('错误', '下载模型失败，请检查网络连接。');
    } finally {
      setIsLoading(false);
    }
  };

  // 调整模型大小
  const adjustModelSize = (delta) => {
    const newSize = Math.max(0.1, Math.min(2, modelSize + delta));
    setModelSize(newSize);
    
    if (modelRef.current) {
      modelRef.current.scale.set(newSize, newSize, newSize);
    }
  };

  // 切换模式
  const switchMode = (mode) => {
    setCurrentMode(mode);
    
    // 如果切换到唤醒模式，设置isWakingUp为true
    if (mode === BubbleModes.WAKE_UP) {
      setIsWakingUp(true);
    }
  };

  // 处理气泡点击事件
  const handleBubbleClick = () => {
    switchMode(BubbleModes.WAKE_UP);
  };

  // 预设模型下载
  const downloadPresetModel = () => {
    // 这里使用一个示例模型URL，实际项目中应替换为真实的模型下载链接
    const modelUrl = 'https://threejs.org/examples/models/gltf/Duck/glTF/Duck.gltf';
    downloadModel(modelUrl, 'duck');
  };

  return (
    <TouchableOpacity 
      style={[styles.container, { width: size, height: size }]}
      onPress={handleBubbleClick}
      activeOpacity={1}
    >
      <View ref={canvasRef} style={styles.canvas} />
      
      {/* 控制按钮 */}
      <View style={styles.controls}>
        {/* 加载模型按钮 */}
        <TouchableOpacity
          style={styles.controlButton}
          onPress={(e) => {
            e.stopPropagation();
            pickModelFromLocal();
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="folder-open" size={20} color="#007AFF" />
        </TouchableOpacity>
        
        {/* 下载模型按钮 */}
        <TouchableOpacity
          style={styles.controlButton}
          onPress={(e) => {
            e.stopPropagation();
            downloadPresetModel();
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="cloud-download" size={20} color="#007AFF" />
        </TouchableOpacity>
        
        {/* 缩小模型按钮 */}
        <TouchableOpacity
          style={styles.controlButton}
          onPress={(e) => {
            e.stopPropagation();
            adjustModelSize(-0.1);
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="remove" size={20} color="#007AFF" />
        </TouchableOpacity>
        
        {/* 放大模型按钮 */}
        <TouchableOpacity
          style={styles.controlButton}
          onPress={(e) => {
            e.stopPropagation();
            adjustModelSize(0.1);
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>
      
      {/* 模式选择按钮 */}
      <View style={styles.modeControls}>
        <TouchableOpacity
          style={[styles.modeButton, currentMode === BubbleModes.IDLE && styles.activeModeButton]}
          onPress={(e) => {
            e.stopPropagation();
            switchMode(BubbleModes.IDLE);
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.modeButtonText, currentMode === BubbleModes.IDLE && styles.activeModeButtonText]}>待机</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.modeButton, currentMode === BubbleModes.GAMING && styles.activeModeButton]}
          onPress={(e) => {
            e.stopPropagation();
            switchMode(BubbleModes.GAMING);
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.modeButtonText, currentMode === BubbleModes.GAMING && styles.activeModeButtonText]}>游戏</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.modeButton, currentMode === BubbleModes.READING && styles.activeModeButton]}
          onPress={(e) => {
            e.stopPropagation();
            switchMode(BubbleModes.READING);
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.modeButtonText, currentMode === BubbleModes.READING && styles.activeModeButtonText]}>看书</Text>
        </TouchableOpacity>
      </View>
      
      {/* 加载指示器 */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    borderRadius: 100,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  canvas: {
    flex: 1,
  },
  controls: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 100,
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modeControls: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  modeButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  activeModeButton: {
    backgroundColor: 'rgba(0, 122, 255, 0.8)',
  },
  modeButtonText: {
    fontSize: 12,
    color: '#000',
    fontWeight: '500',
  },
  activeModeButtonText: {
    color: '#fff',
  },
});

export default BubbleContainer;