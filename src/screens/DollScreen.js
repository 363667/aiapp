import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { dollAnimationService, ActionTypes, EmotionTypes } from '../services/DollAnimationService';

const DollScreen = () => {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const dollRef = useRef(null);
  const controlsRef = useRef(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [currentAction, setCurrentAction] = useState(ActionTypes.STAND);
  const [currentEmotion, setCurrentEmotion] = useState(EmotionTypes.NEUTRAL);
  const [textInput, setTextInput] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);

  // 下载人偶模型为图片
  const downloadDollModel = async () => {
    try {
      setIsDownloading(true);
      
      // 检查是否有写入权限
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('权限错误', '需要存储权限才能下载模型');
        setIsDownloading(false);
        return;
      }

      if (!rendererRef.current) {
        Alert.alert('错误', '模型未加载完成');
        setIsDownloading(false);
        return;
      }

      // 渲染当前场景
      rendererRef.current.render(sceneRef.current, cameraRef.current);

      // 生成图片数据
      const dataURL = rendererRef.current.domElement.toDataURL('image/png');

      // 保存到文件系统
      const fileName = `doll_model_${Date.now()}.png`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      // 转换base64为文件
      const base64Data = dataURL.split(',')[1];
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // 保存到相册
      const asset = await MediaLibrary.createAssetAsync(fileUri);
      await MediaLibrary.createAlbumAsync('AI Assistant', asset, false);
      
      Alert.alert('成功', '人偶模型已下载到相册');
    } catch (error) {
      console.error('下载模型失败:', error);
      Alert.alert('错误', '下载失败，请重试');
    } finally {
      setIsDownloading(false);
    }
  };

  // 初始化3D场景
  useEffect(() => {
    if (!canvasRef.current) return;

    // 创建场景
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);
    sceneRef.current = scene;

    // 创建相机
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 5;
    cameraRef.current = camera;

    // 创建渲染器
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    canvasRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 添加轨道控制器
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // 添加光源
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    scene.add(directionalLight);

    // 创建女性人偶模型
    const doll = createFemaleDoll();
    scene.add(doll);
    dollRef.current = doll;

    // 初始化动画服务
    const initAnimationService = async () => {
      try {
        await dollAnimationService.initialize();
        // 开始播放默认动作和表情
        setIsAnimating(true);
        dollAnimationService.playAction(ActionTypes.STAND, dollRef.current);
        dollAnimationService.playEmotion(EmotionTypes.NEUTRAL, dollRef.current);
      } catch (error) {
        console.error('初始化动画服务失败:', error);
      }
    };

    initAnimationService();

    // 动画循环
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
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
      // 停止动画
      dollAnimationService.stopAnimation();
    };
  }, []);

  // 创建女性人偶模型
  const createFemaleDoll = (style = 'default') => {
    const group = new THREE.Group();

    // 头部
    const headGeometry = new THREE.SphereGeometry(0.8, 32, 32);
    const headMaterial = new THREE.MeshPhongMaterial({ color: 0xffdbac });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 3;
    group.add(head);

    // 头发 - 根据样式选择不同的发型
    let hair;
    const hairMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
    
    switch (style) {
      case 'long':
        // 长发
        const longHairGeometry = new THREE.CylinderGeometry(0.9, 1.0, 1.2, 32, 1, true);
        hair = new THREE.Mesh(longHairGeometry, hairMaterial);
        hair.position.y = 3.6;
        hair.rotation.x = Math.PI / 2;
        break;
      case 'curly':
        // 卷发
        const curlyHairGeometry = new THREE.SphereGeometry(1.0, 32, 32);
        hair = new THREE.Mesh(curlyHairGeometry, hairMaterial);
        hair.position.y = 3.5;
        break;
      case 'bob':
        // 波波头
        const bobHairGeometry = new THREE.CylinderGeometry(0.9, 0.9, 0.4, 32, 1, true);
        hair = new THREE.Mesh(bobHairGeometry, hairMaterial);
        hair.position.y = 3.2;
        hair.rotation.x = Math.PI / 2;
        break;
      default:
        // 默认发型
        const defaultHairGeometry = new THREE.CylinderGeometry(0.85, 0.9, 0.6, 32, 1, true);
        hair = new THREE.Mesh(defaultHairGeometry, hairMaterial);
        hair.position.y = 3.3;
        hair.rotation.x = Math.PI / 2;
    }
    group.add(hair);

    // 身体 - 更现代的形状
    const bodyGeometry = new THREE.CylinderGeometry(0.5, 0.7, 1.8, 32);
    const bodyMaterial = new THREE.MeshPhongMaterial({ color: 0x4169e1 });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1;
    group.add(body);

    // 四肢
    const limbGeometry = new THREE.CylinderGeometry(0.18, 0.18, 1.4, 16);
    const limbMaterial = new THREE.MeshPhongMaterial({ color: 0xffdbac });

    // 左臂
    const leftArm = new THREE.Mesh(limbGeometry, limbMaterial);
    leftArm.position.set(-0.9, 1.5, 0);
    leftArm.rotation.z = Math.PI / 5;
    group.add(leftArm);

    // 右臂
    const rightArm = new THREE.Mesh(limbGeometry, limbMaterial);
    rightArm.position.set(0.9, 1.5, 0);
    rightArm.rotation.z = -Math.PI / 5;
    group.add(rightArm);

    // 左腿
    const legGeometry = new THREE.CylinderGeometry(0.2, 0.15, 1.6, 16);
    const leftLeg = new THREE.Mesh(legGeometry, limbMaterial);
    leftLeg.position.set(-0.3, -0.8, 0);
    leftLeg.rotation.z = Math.PI / 15;
    group.add(leftLeg);

    // 右腿
    const rightLeg = new THREE.Mesh(legGeometry, limbMaterial);
    rightLeg.position.set(0.3, -0.8, 0);
    rightLeg.rotation.z = -Math.PI / 15;
    group.add(rightLeg);

    // 添加简单的面部特征
    const eyeGeometry = new THREE.SphereGeometry(0.1, 16, 16);
    const eyeMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
    
    // 左眼
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.25, 3.2, 0.7);
    group.add(leftEye);
    
    // 右眼
    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.25, 3.2, 0.7);
    group.add(rightEye);

    // 嘴巴
    const mouthGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16, 1, true);
    const mouthMaterial = new THREE.MeshPhongMaterial({ color: 0xff69b4 });
    const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
    mouth.position.set(0, 2.7, 0.75);
    mouth.rotation.x = Math.PI / 2;
    group.add(mouth);

    return group;
  };

  // 调整模型颜色
  const changeDollColor = (part, color) => {
    if (!dollRef.current) return;

    const parts = {
      head: 0,
      hair: 1,
      body: 2,
      leftArm: 3,
      rightArm: 4,
      leftLeg: 5,
      rightLeg: 6,
    };

    const partIndex = parts[part];
    if (partIndex !== undefined && dollRef.current.children[partIndex]) {
      dollRef.current.children[partIndex].material.color.set(color);
    }
  };

  // 切换发型样式
  const changeHairStyle = (style) => {
    if (!sceneRef.current || !dollRef.current) return;

    // 移除当前人偶
    sceneRef.current.remove(dollRef.current);

    // 创建新样式的人偶
    const newDoll = createFemaleDoll(style);
    sceneRef.current.add(newDoll);
    dollRef.current = newDoll;

    // 重新开始动画
    if (isAnimating) {
      dollAnimationService.playAction(currentAction, dollRef.current);
      dollAnimationService.playEmotion(currentEmotion, dollRef.current);
    }

    console.log(`切换到 ${style} 发型`);
  };

  // 切换动作
  const changeAction = (actionType) => {
    if (!dollRef.current) return;

    setCurrentAction(actionType);
    dollAnimationService.playAction(actionType, dollRef.current);
    console.log(`切换到 ${actionType} 动作`);
  };

  // 切换表情
  const changeEmotion = (emotionType) => {
    if (!dollRef.current) return;

    setCurrentEmotion(emotionType);
    dollAnimationService.playEmotion(emotionType, dollRef.current);
    console.log(`切换到 ${emotionType} 表情`);
  };

  // 处理文本输入，自动匹配动作和表情
  const handleTextInput = async () => {
    if (!textInput.trim() || !dollRef.current) return;

    try {
      // 根据文本内容匹配动作和表情
      const { emotion, action } = await dollAnimationService.matchEmotionAndAction(textInput);
      
      // 应用匹配的动作和表情
      setCurrentAction(action);
      setCurrentEmotion(emotion);
      dollAnimationService.playAction(action, dollRef.current);
      dollAnimationService.playEmotion(emotion, dollRef.current);
      
      console.log(`根据文本 "${textInput}" 匹配到动作: ${action}, 表情: ${emotion}`);
      
      // 清空输入框
      setTextInput('');
    } catch (error) {
      console.error('处理文本输入失败:', error);
      Alert.alert('错误', '处理文本输入失败，请重试');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>3D人偶模型</Text>
          <Text style={styles.subtitle}>自定义您的AI伙伴</Text>
        </View>
        <TouchableOpacity
          style={styles.downloadButton}
          onPress={downloadDollModel}
          disabled={isDownloading}
          activeOpacity={0.7}
        >
          <Ionicons 
            name="download-outline" 
            size={24} 
            color="#007AFF" 
          />
          <Text style={styles.downloadButtonText}>
            {isDownloading ? '下载中...' : '下载'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 3D渲染区域 */}
        <View style={styles.canvasContainer}>
          <View ref={canvasRef} style={styles.canvas} />
        </View>

        {/* 控制选项 */}
        <View style={styles.controlsSection}>
          <Text style={styles.sectionTitle}>外观自定义</Text>

          {/* 颜色选择 */}
          <View style={styles.colorSection}>
            <Text style={styles.subtitle}>头发颜色</Text>
            <View style={styles.colorOptions}>
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#333333' }]}
                onPress={() => changeDollColor('hair', '#333333')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#ff6600' }]}
                onPress={() => changeDollColor('hair', '#ff6600')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#0066cc' }]}
                onPress={() => changeDollColor('hair', '#0066cc')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#cc0066' }]}
                onPress={() => changeDollColor('hair', '#cc0066')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#8b4513' }]}
                onPress={() => changeDollColor('hair', '#8b4513')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#ffd700' }]}
                onPress={() => changeDollColor('hair', '#ffd700')}
                activeOpacity={0.7}
              />
            </View>
          </View>

          <View style={styles.colorSection}>
            <Text style={styles.subtitle}>身体颜色</Text>
            <View style={styles.colorOptions}>
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#ff69b4' }]}
                onPress={() => changeDollColor('body', '#ff69b4')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#4169e1' }]}
                onPress={() => changeDollColor('body', '#4169e1')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#32cd32' }]}
                onPress={() => changeDollColor('body', '#32cd32')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#ffd700' }]}
                onPress={() => changeDollColor('body', '#ffd700')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#ff8c00' }]}
                onPress={() => changeDollColor('body', '#ff8c00')}
                activeOpacity={0.7}
              />
              <TouchableOpacity
                style={[styles.colorOption, { backgroundColor: '#9370db' }]}
                onPress={() => changeDollColor('body', '#9370db')}
                activeOpacity={0.7}
              />
            </View>
          </View>

          {/* 发型样式选择 */}
          <View style={styles.styleSection}>
            <Text style={styles.subtitle}>发型样式</Text>
            <View style={styles.styleOptions}>
              <TouchableOpacity
                style={styles.styleOption}
                onPress={() => changeHairStyle('default')}
                activeOpacity={0.7}
              >
                <View style={styles.styleIcon}>
                  <Ionicons name="hairstyle" size={24} color="#333" />
                </View>
                <Text style={styles.styleText}>默认</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.styleOption}
                onPress={() => changeHairStyle('long')}
                activeOpacity={0.7}
              >
                <View style={styles.styleIcon}>
                  <Ionicons name="woman" size={24} color="#333" />
                </View>
                <Text style={styles.styleText}>长发</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.styleOption}
                onPress={() => changeHairStyle('curly')}
                activeOpacity={0.7}
              >
                <View style={styles.styleIcon}>
                  <Ionicons name="woman" size={24} color="#333" />
                </View>
                <Text style={styles.styleText}>卷发</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.styleOption}
                onPress={() => changeHairStyle('bob')}
                activeOpacity={0.7}
              >
                <View style={styles.styleIcon}>
                  <Ionicons name="woman" size={24} color="#333" />
                </View>
                <Text style={styles.styleText}>波波头</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 动作选择 */}
          <View style={styles.actionSection}>
            <Text style={styles.subtitle}>动作选择</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.actionScrollView}>
              <View style={styles.actionOptions}>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.STAND && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.STAND)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="person" size={24} color={currentAction === ActionTypes.STAND ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.STAND && styles.actionTextActive]}>站立</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.WALK && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.WALK)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="walk" size={24} color={currentAction === ActionTypes.WALK ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.WALK && styles.actionTextActive]}>行走</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.SIT && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.SIT)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="chair" size={24} color={currentAction === ActionTypes.SIT ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.SIT && styles.actionTextActive]}>坐姿</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.WAVE && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.WAVE)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="hand-right" size={24} color={currentAction === ActionTypes.WAVE ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.WAVE && styles.actionTextActive]}>挥手</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.CLAP && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.CLAP)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="happy" size={24} color={currentAction === ActionTypes.CLAP ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.CLAP && styles.actionTextActive]}>鼓掌</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.THINK && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.THINK)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="bulb" size={24} color={currentAction === ActionTypes.THINK ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.THINK && styles.actionTextActive]}>思考</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.CELEBRATE && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.CELEBRATE)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="trophy" size={24} color={currentAction === ActionTypes.CELEBRATE ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.CELEBRATE && styles.actionTextActive]}>庆祝</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.CRY && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.CRY)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="sad" size={24} color={currentAction === ActionTypes.CRY ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.CRY && styles.actionTextActive]}>哭泣</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.LAUGH && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.LAUGH)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="laugh" size={24} color={currentAction === ActionTypes.LAUGH ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.LAUGH && styles.actionTextActive]}>大笑</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionOption, currentAction === ActionTypes.ANGRY && styles.actionOptionActive]}
                  onPress={() => changeAction(ActionTypes.ANGRY)}
                  activeOpacity={0.7}
                >
                  <View style={styles.actionIcon}>
                    <Ionicons name="angry" size={24} color={currentAction === ActionTypes.ANGRY ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.actionText, currentAction === ActionTypes.ANGRY && styles.actionTextActive]}>生气</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>

          {/* 表情选择 */}
          <View style={styles.emotionSection}>
            <Text style={styles.subtitle}>表情选择</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.emotionScrollView}>
              <View style={styles.emotionOptions}>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.NEUTRAL && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.NEUTRAL)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="happy" size={24} color={currentEmotion === EmotionTypes.NEUTRAL ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.NEUTRAL && styles.emotionTextActive]}>中性</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.HAPPY && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.HAPPY)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="happy" size={24} color={currentEmotion === EmotionTypes.HAPPY ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.HAPPY && styles.emotionTextActive]}>开心</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.SAD && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.SAD)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="sad" size={24} color={currentEmotion === EmotionTypes.SAD ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.SAD && styles.emotionTextActive]}>悲伤</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.ANGRY && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.ANGRY)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="angry" size={24} color={currentEmotion === EmotionTypes.ANGRY ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.ANGRY && styles.emotionTextActive]}>愤怒</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.SURPRISED && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.SURPRISED)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="eye" size={24} color={currentEmotion === EmotionTypes.SURPRISED ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.SURPRISED && styles.emotionTextActive]}>惊讶</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.EXCITED && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.EXCITED)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="heart" size={24} color={currentEmotion === EmotionTypes.EXCITED ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.EXCITED && styles.emotionTextActive]}>兴奋</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.CALM && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.CALM)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="moon" size={24} color={currentEmotion === EmotionTypes.CALM ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.CALM && styles.emotionTextActive]}>平静</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.emotionOption, currentEmotion === EmotionTypes.CONFUSED && styles.emotionOptionActive]}
                  onPress={() => changeEmotion(EmotionTypes.CONFUSED)}
                  activeOpacity={0.7}
                >
                  <View style={styles.emotionIcon}>
                    <Ionicons name="help-circle" size={24} color={currentEmotion === EmotionTypes.CONFUSED ? '#007AFF' : '#333'} />
                  </View>
                  <Text style={[styles.emotionText, currentEmotion === EmotionTypes.CONFUSED && styles.emotionTextActive]}>困惑</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>

          {/* 文本输入区域 */}
          <View style={styles.textInputSection}>
            <Text style={styles.subtitle}>情感匹配</Text>
            <View style={styles.textInputContainer}>
              <TextInput
                style={styles.textInput}
                placeholder="输入文本，自动匹配动作和表情..."
                placeholderTextColor="#999"
                value={textInput}
                onChangeText={setTextInput}
                multiline
                numberOfLines={3}
                maxLength={200}
              />
              <TouchableOpacity
                style={styles.textInputButton}
                onPress={handleTextInput}
                activeOpacity={0.7}
              >
                <Ionicons name="send" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.textInputHint}>示例："我很高兴今天天气很好！"、"我很伤心，因为我失去了我的宠物"</Text>
          </View>

          {/* 操作说明 */}
          <View style={styles.instructionsSection}>
            <Text style={styles.sectionTitle}>操作指南</Text>
            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Ionicons name="hand-right" size={20} color="#007AFF" />
              </View>
              <Text style={styles.instructionText}>拖动屏幕旋转视角</Text>
            </View>
            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Ionicons name="expand" size={20} color="#007AFF" />
              </View>
              <Text style={styles.instructionText}>双指缩放调整大小</Text>
            </View>
            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Ionicons name="color-fill" size={20} color="#007AFF" />
              </View>
              <Text style={styles.instructionText}>点击颜色更改外观</Text>
            </View>
            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Ionicons name="walk" size={20} color="#007AFF" />
              </View>
              <Text style={styles.instructionText}>选择动作控制人偶行为</Text>
            </View>
            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Ionicons name="happy" size={20} color="#007AFF" />
              </View>
              <Text style={styles.instructionText}>选择表情改变人偶情绪</Text>
            </View>
            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Ionicons name="text" size={20} color="#007AFF" />
              </View>
              <Text style={styles.instructionText}>输入文本自动匹配动作和表情</Text>
            </View>
          </View>
        </View>

        {/* 底部提示 */}
        <View style={styles.bottomTip}>
          <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
          <Text style={styles.bottomTipText}>
            您可以创建多个不同风格的人偶，为每个场景选择合适的形象
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F0F8FF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  downloadButtonText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  scrollView: {
    flex: 1,
  },
  canvasContainer: {
    width: '100%',
    height: 500,
    backgroundColor: '#fff',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  canvas: {
    width: '100%',
    height: '100%',
  },
  controlsSection: {
    padding: 24,
    backgroundColor: '#fff',
    marginBottom: 20,
    borderRadius: 12,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  colorSection: {
    marginBottom: 24,
  },
  colorOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  colorOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  instructionsSection: {
    padding: 24,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  instructionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionText: {
    fontSize: 16,
    color: '#666',
    flex: 1,
  },
  bottomTip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  bottomTipText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    marginLeft: 8,
    lineHeight: 20,
  },
  // 动作选择样式
  actionSection: {
    marginBottom: 24,
  },
  actionScrollView: {
    flexGrow: 0,
  },
  actionOptions: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  actionOption: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 24,
  },
  actionOptionActive: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#1976D2',
  },
  actionIcon: {
    marginBottom: 6,
  },
  actionText: {
    fontSize: 13,
    color: '#333',
  },
  actionTextActive: {
    color: '#1976D2',
    fontWeight: '600',
  },
  // 表情选择样式
  emotionSection: {
    marginBottom: 24,
  },
  emotionScrollView: {
    flexGrow: 0,
  },
  emotionOptions: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  emotionOption: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 24,
  },
  emotionOptionActive: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#1976D2',
  },
  emotionIcon: {
    marginBottom: 6,
  },
  emotionText: {
    fontSize: 13,
    color: '#333',
  },
  emotionTextActive: {
    color: '#1976D2',
    fontWeight: '600',
  },
  // 文本输入样式
  textInputSection: {
    marginBottom: 24,
  },
  textInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  textInput: {
    flex: 1,
    minHeight: 90,
    padding: 14,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    marginRight: 12,
    fontSize: 15,
    color: '#333',
    textAlignVertical: 'top',
  },
  textInputButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1976D2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  textInputHint: {
    fontSize: 13,
    color: '#999',
    marginTop: 6,
  },
});

export default DollScreen;