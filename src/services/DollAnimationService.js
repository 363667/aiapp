import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

// 动作类型定义
export const ActionTypes = {
  STAND: 'stand',
  WALK: 'walk',
  SIT: 'sit',
  WAVE: 'wave',
  CLAP: 'clap',
  THINK: 'think',
  CELEBRATE: 'celebrate',
  CRY: 'cry',
  LAUGH: 'laugh',
  ANGRY: 'angry',
};

// 表情类型定义
export const EmotionTypes = {
  NEUTRAL: 'neutral',
  HAPPY: 'happy',
  SAD: 'sad',
  ANGRY: 'angry',
  SURPRISED: 'surprised',
  FEARFUL: 'fearful',
  DISGUSTED: 'disgusted',
  CONFUSED: 'confused',
  EXCITED: 'excited',
  CALM: 'calm',
  ANXIOUS: 'anxious',
  BORED: 'bored',
  CURIOUS: 'curious',
  EMBARRASSED: 'embarrassed',
  GRATEFUL: 'grateful',
  HOPEFUL: 'hopeful',
  JEALOUS: 'jealous',
  PROUD: 'proud',
  RELIEVED: 'relieved',
  TIRED: 'tired',
};

// 语气类型定义
export const ToneTypes = {
  NEUTRAL: 'neutral',
  FRIENDLY: 'friendly',
  ANGRY: 'angry',
  SAD: 'sad',
  EXCITED: 'excited',
  CALM: 'calm',
  ANXIOUS: 'anxious',
  BORING: 'boring',
  CURIOUS: 'curious',
  EMBARRASSED: 'embarrassed',
  GRATEFUL: 'grateful',
  HOPEFUL: 'hopeful',
  JEALOUS: 'jealous',
  PROUD: 'proud',
  RELIEVED: 'relieved',
  TIRED: 'tired',
};

// 表情与语气的关联映射
const emotionToneMap = {
  [EmotionTypes.NEUTRAL]: [ToneTypes.NEUTRAL, ToneTypes.CALM],
  [EmotionTypes.HAPPY]: [ToneTypes.FRIENDLY, ToneTypes.EXCITED, ToneTypes.GRATEFUL, ToneTypes.HOPEFUL, ToneTypes.PROUD, ToneTypes.RELIEVED],
  [EmotionTypes.SAD]: [ToneTypes.SAD, ToneTypes.ANXIOUS],
  [EmotionTypes.ANGRY]: [ToneTypes.ANGRY, ToneTypes.JEALOUS],
  [EmotionTypes.SURPRISED]: [ToneTypes.EXCITED, ToneTypes.CURIOUS],
  [EmotionTypes.FEARFUL]: [ToneTypes.ANXIOUS],
  [EmotionTypes.DISGUSTED]: [ToneTypes.ANGRY],
  [EmotionTypes.CONFUSED]: [ToneTypes.CURIOUS],
  [EmotionTypes.EXCITED]: [ToneTypes.EXCITED, ToneTypes.FRIENDLY],
  [EmotionTypes.CALM]: [ToneTypes.CALM, ToneTypes.NEUTRAL],
  [EmotionTypes.ANXIOUS]: [ToneTypes.ANXIOUS, ToneTypes.SAD],
  [EmotionTypes.BORED]: [ToneTypes.BORING, ToneTypes.TIRED],
  [EmotionTypes.CURIOUS]: [ToneTypes.CURIOUS],
  [EmotionTypes.EMBARRASSED]: [ToneTypes.EMBARRASSED],
  [EmotionTypes.GRATEFUL]: [ToneTypes.GRATEFUL, ToneTypes.FRIENDLY],
  [EmotionTypes.HOPEFUL]: [ToneTypes.HOPEFUL, ToneTypes.FRIENDLY],
  [EmotionTypes.JEALOUS]: [ToneTypes.JEALOUS, ToneTypes.ANGRY],
  [EmotionTypes.PROUD]: [ToneTypes.PROUD, ToneTypes.FRIENDLY],
  [EmotionTypes.RELIEVED]: [ToneTypes.RELIEVED, ToneTypes.CALM],
  [EmotionTypes.TIRED]: [ToneTypes.TIRED, ToneTypes.BORING],
};

// 文本情感分析关键词
const emotionKeywords = {
  [EmotionTypes.HAPPY]: ['高兴', '开心', '快乐', '喜悦', '兴奋', '愉快', '欢乐', '欣喜', '满足', '幸福'],
  [EmotionTypes.SAD]: ['悲伤', '难过', '伤心', '悲痛', '忧郁', '沮丧', '失落', '痛苦', '哀伤', '哭泣'],
  [EmotionTypes.ANGRY]: ['愤怒', '生气', '恼火', '暴怒', '气愤', '恼怒', '发火', '暴躁', '愤慨', '愤恨'],
  [EmotionTypes.SURPRISED]: ['惊讶', '吃惊', '震惊', '意外', '诧异', '惊异', '惊叹', '惊诧', '惊奇', '讶异'],
  [EmotionTypes.FEARFUL]: ['害怕', '恐惧', '惧怕', '恐慌', '惊恐', '畏惧', '胆怯', '胆战', '心惊', '恐怖'],
  [EmotionTypes.DISGUSTED]: ['厌恶', '反感', '恶心', '憎恶', '嫌弃', '讨厌', '鄙夷', '蔑视', '唾弃', '鄙弃'],
  [EmotionTypes.CONFUSED]: ['困惑', '疑惑', '不解', '迷茫', '茫然', '疑问', '质问', '疑惑', '不解', '迷惑'],
  [EmotionTypes.EXCITED]: ['兴奋', '激动', '亢奋', '激昂', '振奋', '亢奋', '冲动', '狂热', '热衷', '热忱'],
  [EmotionTypes.CALM]: ['平静', '冷静', '平和', '安详', '宁静', '平和', '沉稳', '从容', '淡定', '安宁'],
  [EmotionTypes.ANXIOUS]: ['焦虑', '担忧', '担心', '忧虑', '不安', '紧张', '惶恐', '惊慌', '焦躁', '着急'],
  [EmotionTypes.BORED]: ['无聊', '乏味', '枯燥', '单调', '烦闷', '厌倦', '腻烦', '无趣', '无味', '没趣'],
  [EmotionTypes.CURIOUS]: ['好奇', '兴趣', '想知道', '疑问', '探求', '探究', '探索', '求知', '好奇', '感兴趣'],
  [EmotionTypes.EMBARRASSED]: ['尴尬', '难堪', '难为情', '羞愧', '羞耻', '惭愧', '汗颜', '羞赧', '害羞', '腼腆'],
  [EmotionTypes.GRATEFUL]: ['感激', '感谢', '感恩', '致谢', '谢意', '谢忱', '报答', '酬谢', '致谢', '感恩戴德'],
  [EmotionTypes.HOPEFUL]: ['希望', '期望', '盼望', '期待', '指望', '巴望', '希冀', '祈望', '愿望', '愿景'],
  [EmotionTypes.JEALOUS]: ['嫉妒', '妒忌', '眼红', '吃醋', '嫉恨', '妒嫉', '妒忌', '妒火', '妒意', '妒忌心'],
  [EmotionTypes.PROUD]: ['骄傲', '自豪', '自满', '得意', '傲慢', '高傲', '自大', '自傲', '自尊', '自负'],
  [EmotionTypes.RELIEVED]: [' relief', '放心', '安心', '宽心', '舒心', '安慰', '欣慰', '释然', '放松', '松口气'],
  [EmotionTypes.TIRED]: ['疲倦', '疲惫', '疲劳', '劳累', '疲乏', '困乏', '困倦', '困顿', '疲惫不堪', '精疲力竭'],
};

export class DollAnimationService {
  constructor() {
    this.isInitialized = false;
    this.currentAction = ActionTypes.STAND;
    this.currentEmotion = EmotionTypes.NEUTRAL;
    this.currentTone = ToneTypes.NEUTRAL;
    this.actionProgress = 0;
    this.emotionProgress = 0;
    this.animationSpeed = 0.05;
    this.actionQueue = [];
    this.emotionQueue = [];
    this.isPlaying = false;
  }

  async initialize() {
    try {
      console.log('初始化人偶动画服务...');
      
      // 加载动作和表情数据
      await this.loadAnimationData();
      
      this.isInitialized = true;
      
      store.dispatch(addLog({
        level: 'info',
        message: '人偶动画服务初始化成功',
        source: 'DollAnimationService',
      }));
      
      return true;
    } catch (error) {
      console.error('初始化人偶动画服务失败:', error);
      
      store.dispatch(addLog({
        level: 'error',
        message: `初始化人偶动画服务失败: ${error.message}`,
        source: 'DollAnimationService',
      }));
      
      return false;
    }
  }

  // 加载动画数据
  async loadAnimationData() {
    try {
      // 这里可以加载预定义的动作和表情数据
      // 实际应用中，可能需要从文件或网络加载
      console.log('加载动画数据...');
      
      // 模拟加载过程
      await new Promise(resolve => setTimeout(resolve, 100));
      
      return true;
    } catch (error) {
      console.error('加载动画数据失败:', error);
      return false;
    }
  }

  // 获取动作配置
  getActionConfig(actionType) {
    const actionConfigs = {
      [ActionTypes.STAND]: {
        name: '站立',
        duration: 2000,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.5, leftArm: { rotation: { z: Math.PI / 6 } }, rightArm: { rotation: { z: -Math.PI / 6 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
      [ActionTypes.WALK]: {
        name: '行走',
        duration: 1500,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 3 } }, rightArm: { rotation: { z: -Math.PI / 6 } }, leftLeg: { rotation: { z: -Math.PI / 4 } }, rightLeg: { rotation: { z: Math.PI / 4 } } },
          { time: 0.5, leftArm: { rotation: { z: -Math.PI / 6 } }, rightArm: { rotation: { z: Math.PI / 3 } }, leftLeg: { rotation: { z: Math.PI / 4 } }, rightLeg: { rotation: { z: -Math.PI / 4 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 3 } }, rightArm: { rotation: { z: -Math.PI / 6 } }, leftLeg: { rotation: { z: -Math.PI / 4 } }, rightLeg: { rotation: { z: Math.PI / 4 } } },
        ],
      },
      [ActionTypes.SIT]: {
        name: '坐姿',
        duration: 1000,
        keyframes: [
          { time: 0, body: { position: { y: 1 } }, leftLeg: { rotation: { z: 0 } }, rightLeg: { rotation: { z: 0 } } },
          { time: 1, body: { position: { y: 0.5 } }, leftLeg: { rotation: { z: Math.PI / 2 } }, rightLeg: { rotation: { z: Math.PI / 2 } } },
        ],
      },
      [ActionTypes.WAVE]: {
        name: '挥手',
        duration: 1000,
        keyframes: [
          { time: 0, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.25, rightArm: { rotation: { z: Math.PI / 2 } } },
          { time: 0.5, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.75, rightArm: { rotation: { z: Math.PI / 2 } } },
          { time: 1, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
      [ActionTypes.CLAP]: {
        name: '鼓掌',
        duration: 800,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.5, leftArm: { rotation: { z: -Math.PI / 3 } }, rightArm: { rotation: { z: Math.PI / 3 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
      [ActionTypes.THINK]: {
        name: '思考',
        duration: 2000,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.5, leftArm: { rotation: { z: Math.PI / 2 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
      [ActionTypes.CELEBRATE]: {
        name: '庆祝',
        duration: 1200,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.5, leftArm: { rotation: { z: Math.PI / 2 } }, rightArm: { rotation: { z: Math.PI / 2 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
      [ActionTypes.CRY]: {
        name: '哭泣',
        duration: 2000,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.5, leftArm: { rotation: { z: Math.PI / 3 } }, rightArm: { rotation: { z: Math.PI / 3 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
      [ActionTypes.LAUGH]: {
        name: '大笑',
        duration: 1500,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.5, leftArm: { rotation: { z: Math.PI / 4 } }, rightArm: { rotation: { z: -Math.PI / 4 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
      [ActionTypes.ANGRY]: {
        name: '生气',
        duration: 2000,
        keyframes: [
          { time: 0, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
          { time: 0.5, leftArm: { rotation: { z: Math.PI / 2 } }, rightArm: { rotation: { z: -Math.PI / 2 } } },
          { time: 1, leftArm: { rotation: { z: Math.PI / 5 } }, rightArm: { rotation: { z: -Math.PI / 5 } } },
        ],
      },
    };

    return actionConfigs[actionType] || actionConfigs[ActionTypes.STAND];
  }

  // 获取表情配置
  getEmotionConfig(emotionType) {
    const emotionConfigs = {
      [EmotionTypes.NEUTRAL]: {
        name: '中性',
        eyeScale: 1,
        mouthScale: 1,
        mouthRotation: 0,
      },
      [EmotionTypes.HAPPY]: {
        name: '开心',
        eyeScale: 1.1,
        mouthScale: 1.5,
        mouthRotation: -Math.PI / 12,
      },
      [EmotionTypes.SAD]: {
        name: '悲伤',
        eyeScale: 0.9,
        mouthScale: 0.8,
        mouthRotation: Math.PI / 12,
      },
      [EmotionTypes.ANGRY]: {
        name: '愤怒',
        eyeScale: 1.2,
        mouthScale: 1.2,
        mouthRotation: Math.PI / 8,
      },
      [EmotionTypes.SURPRISED]: {
        name: '惊讶',
        eyeScale: 1.3,
        mouthScale: 1.4,
        mouthRotation: 0,
      },
      [EmotionTypes.FEARFUL]: {
        name: '害怕',
        eyeScale: 1.2,
        mouthScale: 0.7,
        mouthRotation: Math.PI / 10,
      },
      [EmotionTypes.DISGUSTED]: {
        name: '厌恶',
        eyeScale: 0.9,
        mouthScale: 0.9,
        mouthRotation: Math.PI / 10,
      },
      [EmotionTypes.CONFUSED]: {
        name: '困惑',
        eyeScale: 1.1,
        mouthScale: 0.9,
        mouthRotation: 0,
      },
      [EmotionTypes.EXCITED]: {
        name: '兴奋',
        eyeScale: 1.2,
        mouthScale: 1.4,
        mouthRotation: -Math.PI / 10,
      },
      [EmotionTypes.CALM]: {
        name: '平静',
        eyeScale: 1,
        mouthScale: 1,
        mouthRotation: 0,
      },
      [EmotionTypes.ANXIOUS]: {
        name: '焦虑',
        eyeScale: 1.1,
        mouthScale: 0.8,
        mouthRotation: Math.PI / 12,
      },
      [EmotionTypes.BORED]: {
        name: '无聊',
        eyeScale: 0.9,
        mouthScale: 0.9,
        mouthRotation: 0,
      },
      [EmotionTypes.CURIOUS]: {
        name: '好奇',
        eyeScale: 1.2,
        mouthScale: 1.1,
        mouthRotation: 0,
      },
      [EmotionTypes.EMBARRASSED]: {
        name: '尴尬',
        eyeScale: 1,
        mouthScale: 0.8,
        mouthRotation: 0,
      },
      [EmotionTypes.GRATEFUL]: {
        name: '感激',
        eyeScale: 1.1,
        mouthScale: 1.3,
        mouthRotation: -Math.PI / 12,
      },
      [EmotionTypes.HOPEFUL]: {
        name: '希望',
        eyeScale: 1.1,
        mouthScale: 1.2,
        mouthRotation: -Math.PI / 15,
      },
      [EmotionTypes.JEALOUS]: {
        name: '嫉妒',
        eyeScale: 1.1,
        mouthScale: 1,
        mouthRotation: Math.PI / 12,
      },
      [EmotionTypes.PROUD]: {
        name: '骄傲',
        eyeScale: 1.1,
        mouthScale: 1.2,
        mouthRotation: -Math.PI / 15,
      },
      [EmotionTypes.RELIEVED]: {
        name: '释然',
        eyeScale: 1,
        mouthScale: 1.2,
        mouthRotation: -Math.PI / 15,
      },
      [EmotionTypes.TIRED]: {
        name: '疲惫',
        eyeScale: 0.8,
        mouthScale: 0.9,
        mouthRotation: 0,
      },
    };

    return emotionConfigs[emotionType] || emotionConfigs[EmotionTypes.NEUTRAL];
  }

  // 分析文本情感
  analyzeTextEmotion(text) {
    try {
      const lowerText = text.toLowerCase();
      const emotionScores = {};

      // 初始化情感得分
      Object.keys(emotionKeywords).forEach(emotion => {
        emotionScores[emotion] = 0;
      });

      // 计算每个情感的得分
      Object.entries(emotionKeywords).forEach(([emotion, keywords]) => {
        keywords.forEach(keyword => {
          if (lowerText.includes(keyword.toLowerCase())) {
            emotionScores[emotion] += 1;
          }
        });
      });

      // 找出得分最高的情感
      let maxScore = 0;
      let dominantEmotion = EmotionTypes.NEUTRAL;

      Object.entries(emotionScores).forEach(([emotion, score]) => {
        if (score > maxScore) {
          maxScore = score;
          dominantEmotion = emotion;
        }
      });

      // 如果没有检测到明显的情感，返回中性
      if (maxScore === 0) {
        return EmotionTypes.NEUTRAL;
      }

      return dominantEmotion;
    } catch (error) {
      console.error('分析文本情感失败:', error);
      return EmotionTypes.NEUTRAL;
    }
  }

  // 根据情感获取对应的语气
  getToneFromEmotion(emotion) {
    const possibleTones = emotionToneMap[emotion] || [ToneTypes.NEUTRAL];
    return possibleTones[0]; // 返回第一个匹配的语气
  }

  // 根据文本自动匹配表情和动作
  async matchEmotionAndAction(text) {
    try {
      // 分析文本情感
      const emotion = this.analyzeTextEmotion(text);
      
      // 根据情感选择合适的动作
      let action = ActionTypes.STAND;
      switch (emotion) {
        case EmotionTypes.HAPPY:
        case EmotionTypes.EXCITED:
        case EmotionTypes.GRATEFUL:
          action = ActionTypes.LAUGH;
          break;
        case EmotionTypes.SAD:
        case EmotionTypes.CRY:
          action = ActionTypes.CRY;
          break;
        case EmotionTypes.ANGRY:
          action = ActionTypes.ANGRY;
          break;
        case EmotionTypes.SURPRISED:
        case EmotionTypes.CURIOUS:
          action = ActionTypes.THINK;
          break;
        case EmotionTypes.CELEBRATE:
          action = ActionTypes.CELEBRATE;
          break;
        default:
          action = ActionTypes.STAND;
      }

      // 获取对应的语气
      const tone = this.getToneFromEmotion(emotion);

      return {
        emotion,
        action,
        tone,
      };
    } catch (error) {
      console.error('匹配情感和动作失败:', error);
      return {
        emotion: EmotionTypes.NEUTRAL,
        action: ActionTypes.STAND,
        tone: ToneTypes.NEUTRAL,
      };
    }
  }

  // 播放动作
  playAction(actionType, dollRef) {
    try {
      if (!dollRef || !this.isInitialized) {
        return false;
      }

      this.currentAction = actionType;
      this.actionProgress = 0;
      this.isPlaying = true;

      const actionConfig = this.getActionConfig(actionType);
      const startTime = Date.now();

      const animate = () => {
        if (!this.isPlaying) {
          return;
        }

        const elapsed = Date.now() - startTime;
        this.actionProgress = (elapsed % actionConfig.duration) / actionConfig.duration;

        // 计算当前帧的姿态
        const currentPose = this.interpolateKeyframes(actionConfig.keyframes, this.actionProgress);

        // 应用姿态到模型
        this.applyPoseToDoll(dollRef, currentPose);

        requestAnimationFrame(animate);
      };

      animate();

      return true;
    } catch (error) {
      console.error('播放动作失败:', error);
      return false;
    }
  }

  // 播放表情
  playEmotion(emotionType, dollRef) {
    try {
      if (!dollRef || !this.isInitialized) {
        return false;
      }

      this.currentEmotion = emotionType;

      const emotionConfig = this.getEmotionConfig(emotionType);

      // 应用表情到模型
      this.applyEmotionToDoll(dollRef, emotionConfig);

      return true;
    } catch (error) {
      console.error('播放表情失败:', error);
      return false;
    }
  }

  // 插值计算关键帧
  interpolateKeyframes(keyframes, progress) {
    try {
      if (keyframes.length === 0) {
        return {};
      }

      if (keyframes.length === 1) {
        return keyframes[0];
      }

      // 找到当前进度所在的两个关键帧
      let startKeyframe = keyframes[0];
      let endKeyframe = keyframes[keyframes.length - 1];

      for (let i = 0; i < keyframes.length - 1; i++) {
        if (progress >= keyframes[i].time && progress <= keyframes[i + 1].time) {
          startKeyframe = keyframes[i];
          endKeyframe = keyframes[i + 1];
          break;
        }
      }

      // 计算两个关键帧之间的插值进度
      const localProgress = (progress - startKeyframe.time) / (endKeyframe.time - startKeyframe.time);

      // 插值计算每个部分的姿态
      const interpolatedPose = {};

      // 插值计算手臂姿态
      if (startKeyframe.leftArm && endKeyframe.leftArm) {
        interpolatedPose.leftArm = {
          rotation: {
            z: this.interpolateValue(startKeyframe.leftArm.rotation.z, endKeyframe.leftArm.rotation.z, localProgress),
          },
        };
      }

      if (startKeyframe.rightArm && endKeyframe.rightArm) {
        interpolatedPose.rightArm = {
          rotation: {
            z: this.interpolateValue(startKeyframe.rightArm.rotation.z, endKeyframe.rightArm.rotation.z, localProgress),
          },
        };
      }

      // 插值计算腿部姿态
      if (startKeyframe.leftLeg && endKeyframe.leftLeg) {
        interpolatedPose.leftLeg = {
          rotation: {
            z: this.interpolateValue(startKeyframe.leftLeg.rotation.z, endKeyframe.leftLeg.rotation.z, localProgress),
          },
        };
      }

      if (startKeyframe.rightLeg && endKeyframe.rightLeg) {
        interpolatedPose.rightLeg = {
          rotation: {
            z: this.interpolateValue(startKeyframe.rightLeg.rotation.z, endKeyframe.rightLeg.rotation.z, localProgress),
          },
        };
      }

      // 插值计算身体姿态
      if (startKeyframe.body && endKeyframe.body) {
        interpolatedPose.body = {
          position: {
            y: this.interpolateValue(startKeyframe.body.position.y, endKeyframe.body.position.y, localProgress),
          },
        };
      }

      return interpolatedPose;
    } catch (error) {
      console.error('插值计算关键帧失败:', error);
      return {};
    }
  }

  // 插值计算单个值
  interpolateValue(start, end, progress) {
    return start + (end - start) * progress;
  }

  // 应用姿态到模型
  applyPoseToDoll(dollRef, pose) {
    try {
      if (!dollRef || !pose) {
        return;
      }

      // 应用手臂姿态
      if (pose.leftArm && dollRef.children[3]) {
        if (pose.leftArm.rotation) {
          dollRef.children[3].rotation.z = pose.leftArm.rotation.z;
        }
      }

      if (pose.rightArm && dollRef.children[4]) {
        if (pose.rightArm.rotation) {
          dollRef.children[4].rotation.z = pose.rightArm.rotation.z;
        }
      }

      // 应用腿部姿态
      if (pose.leftLeg && dollRef.children[5]) {
        if (pose.leftLeg.rotation) {
          dollRef.children[5].rotation.z = pose.leftLeg.rotation.z;
        }
      }

      if (pose.rightLeg && dollRef.children[6]) {
        if (pose.rightLeg.rotation) {
          dollRef.children[6].rotation.z = pose.rightLeg.rotation.z;
        }
      }

      // 应用身体姿态
      if (pose.body && dollRef.children[2]) {
        if (pose.body.position) {
          dollRef.children[2].position.y = pose.body.position.y;
        }
      }
    } catch (error) {
      console.error('应用姿态到模型失败:', error);
    }
  }

  // 应用表情到模型
  applyEmotionToDoll(dollRef, emotionConfig) {
    try {
      if (!dollRef || !emotionConfig) {
        return;
      }

      // 应用眼睛缩放
      if (dollRef.children[7] && dollRef.children[8]) {
        dollRef.children[7].scale.set(emotionConfig.eyeScale, emotionConfig.eyeScale, emotionConfig.eyeScale);
        dollRef.children[8].scale.set(emotionConfig.eyeScale, emotionConfig.eyeScale, emotionConfig.eyeScale);
      }

      // 应用嘴巴缩放和旋转
      if (dollRef.children[9]) {
        dollRef.children[9].scale.set(emotionConfig.mouthScale, emotionConfig.mouthScale, emotionConfig.mouthScale);
        dollRef.children[9].rotation.x = Math.PI / 2 + emotionConfig.mouthRotation;
      }
    } catch (error) {
      console.error('应用表情到模型失败:', error);
    }
  }

  // 停止所有动画
  stopAnimation() {
    this.isPlaying = false;
  }

  // 获取所有可用的动作
  getAllActions() {
    return Object.values(ActionTypes);
  }

  // 获取所有可用的表情
  getAllEmotions() {
    return Object.values(EmotionTypes);
  }

  // 清理资源
  async cleanup() {
    try {
      this.stopAnimation();
      console.log('人偶动画服务资源已清理');
    } catch (error) {
      console.error('清理人偶动画服务资源失败:', error);
    }
  }
}

// 导出单例
export const dollAnimationService = new DollAnimationService();