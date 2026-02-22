import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Camera, CameraType } from 'expo-camera';
import * as Vision from 'expo-vision';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import ImageRecognitionService from '../services/ImageRecognitionService';

const ImageRecognitionScreen = () => {
  const [hasPermission, setHasPermission] = useState(null);
  const [cameraType, setCameraType] = useState(CameraType.back);
  const [isScanning, setIsScanning] = useState(false);
  const [recognitionResults, setRecognitionResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastScanTime, setLastScanTime] = useState(0);
  const cameraRef = useRef(null);
  const scanIntervalRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();

    return () => {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
      }
    };
  }, []);

  const startScanning = async () => {
    setIsScanning(true);
    setRecognitionResults([]);
    setError(null);

    // 开始实时扫描
    scanIntervalRef.current = setInterval(async () => {
      const now = Date.now();
      if (now - lastScanTime < 1000) return; // 限制扫描频率
      
      setLastScanTime(now);
      await captureAndRecognize();
    }, 2000);
  };

  const stopScanning = () => {
    setIsScanning(false);
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
  };

  const captureAndRecognize = async () => {
    if (!cameraRef.current) return;

    try {
      setIsLoading(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5,
        skipProcessing: false,
      });

      // 处理图像并识别
      const results = await ImageRecognitionService.recognizeImage(photo.uri);
      setRecognitionResults(results);
      setError(null);

      // 自动讲述识别结果
      if (results.length > 0) {
        await speakRecognitionResults(results);
      }
    } catch (err) {
      setError('识别失败，请重试');
      console.error('识别错误:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const speakRecognitionResults = async (results) => {
    const textToSpeak = results
      .map(result => {
        if (result.type === 'text') {
          return `识别到文字: ${result.text}`;
        } else if (result.type === 'object') {
          return `识别到物品: ${result.label}`;
        }
        return '';
      })
      .filter(Boolean)
      .join('。');

    if (textToSpeak) {
      await Speech.speak(textToSpeak, {
        language: 'zh-CN',
        pitch: 1,
        rate: 0.9,
      });
    }
  };

  const translateResults = async () => {
    if (recognitionResults.length === 0) return;

    try {
      setIsLoading(true);
      const translatedResults = await Promise.all(
        recognitionResults.map(async (result) => {
          if (result.type === 'text') {
            const translation = await ImageRecognitionService.translateText(result.text);
            return { ...result, translatedText: translation };
          }
          return result;
        })
      );
      setRecognitionResults(translatedResults);
    } catch (err) {
      setError('翻译失败，请重试');
      console.error('翻译错误:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const answerQuestion = async () => {
    if (recognitionResults.length === 0) return;

    try {
      setIsLoading(true);
      const context = recognitionResults
        .map(result => {
          if (result.type === 'text') return result.text;
          if (result.type === 'object') return result.label;
          return '';
        })
        .filter(Boolean)
        .join(' ');

      const answer = await ImageRecognitionService.answerQuestion(context);
      setRecognitionResults(prev => [...prev, { type: 'answer', text: answer }]);
    } catch (err) {
      setError('回答失败，请重试');
      console.error('回答错误:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const saveResults = async () => {
    if (recognitionResults.length === 0) return;

    try {
      setIsLoading(true);
      await ImageRecognitionService.saveRecognitionResults(recognitionResults);
      alert('识别结果已保存');
    } catch (err) {
      setError('保存失败，请重试');
      console.error('保存错误:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCameraType = () => {
    setCameraType(
      cameraType === CameraType.back ? CameraType.front : CameraType.back
    );
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>请求相机权限...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>需要相机权限才能使用此功能</Text>
        <TouchableOpacity style={styles.button} onPress={() => Camera.requestCameraPermissionsAsync()}>
          <Text style={styles.buttonText}>授予权限</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.cameraContainer}>
        <Camera
          ref={cameraRef}
          style={styles.camera}
          type={cameraType}
          ratio="16:9"
        >
          <View style={styles.cameraOverlay}>
            <View style={styles.cameraControls}>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={toggleCameraType}
              >
                <Ionicons name="camera-reverse" size={24} color="white" />
              </TouchableOpacity>
              
              {isScanning ? (
                <TouchableOpacity
                  style={[styles.controlButton, styles.stopButton]}
                  onPress={stopScanning}
                >
                  <Ionicons name="stop-circle" size={48} color="red" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.controlButton, styles.startButton]}
                  onPress={startScanning}
                >
                  <Ionicons name="play-circle" size={48} color="white" />
                </TouchableOpacity>
              )}
              
              <TouchableOpacity
                style={styles.controlButton}
                onPress={captureAndRecognize}
              >
                <Ionicons name="scan" size={24} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </Camera>
      </View>

      <View style={styles.resultsContainer}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>处理中...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={48} color="red" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : recognitionResults.length > 0 ? (
          <ScrollView style={styles.resultsList}>
            {recognitionResults.map((result, index) => (
              <View key={index} style={styles.resultItem}>
                {result.type === 'text' ? (
                  <>
                    <View style={styles.resultHeader}>
                      <Ionicons name="text" size={20} color="#007AFF" />
                      <Text style={styles.resultType}>文字识别</Text>
                    </View>
                    <Text style={styles.resultText}>{result.text}</Text>
                    {result.translatedText && (
                      <Text style={styles.translatedText}>{result.translatedText}</Text>
                    )}
                  </>
                ) : result.type === 'object' ? (
                  <>
                    <View style={styles.resultHeader}>
                      <Ionicons name="eye" size={20} color="#4CAF50" />
                      <Text style={styles.resultType}>物品识别</Text>
                    </View>
                    <Text style={styles.resultText}>{result.label}</Text>
                    <Text style={styles.confidenceText}>置信度: {Math.round(result.confidence * 100)}%</Text>
                  </>
                ) : result.type === 'answer' ? (
                  <>
                    <View style={styles.resultHeader}>
                      <Ionicons name="chatbubbles" size={20} color="#FF9800" />
                      <Text style={styles.resultType}>智能回答</Text>
                    </View>
                    <Text style={styles.resultText}>{result.text}</Text>
                  </>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="camera-outline" size={64} color="#CCCCCC" />
            <Text style={styles.emptyText}>点击开始按钮进行扫描</Text>
            <Text style={styles.emptySubText}>系统将自动识别图像中的文字和物品</Text>
          </View>
        )}
      </View>

      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.actionButton, recognitionResults.length === 0 && styles.disabledButton]}
          onPress={translateResults}
          disabled={recognitionResults.length === 0}
        >
          <Ionicons name="language" size={20} color="white" />
          <Text style={styles.actionButtonText}>翻译</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, recognitionResults.length === 0 && styles.disabledButton]}
          onPress={answerQuestion}
          disabled={recognitionResults.length === 0}
        >
          <Ionicons name="help-circle" size={20} color="white" />
          <Text style={styles.actionButtonText}>回答问题</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, recognitionResults.length === 0 && styles.disabledButton]}
          onPress={saveResults}
          disabled={recognitionResults.length === 0}
        >
          <Ionicons name="save" size={20} color="white" />
          <Text style={styles.actionButtonText}>保存</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraContainer: {
    flex: 2,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  cameraControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  controlButton: {
    padding: 10,
  },
  startButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 50,
  },
  stopButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 50,
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: '#121212',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#FFFFFF',
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    marginTop: 10,
    color: 'red',
    fontSize: 16,
    textAlign: 'center',
  },
  resultsList: {
    flex: 1,
  },
  resultItem: {
    backgroundColor: '#1E1E1E',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  resultType: {
    marginLeft: 8,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  resultText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 22,
  },
  translatedText: {
    marginTop: 8,
    color: '#888888',
    fontSize: 14,
    lineHeight: 20,
  },
  confidenceText: {
    marginTop: 4,
    color: '#888888',
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 10,
    color: '#CCCCCC',
    fontSize: 16,
    textAlign: 'center',
  },
  emptySubText: {
    marginTop: 5,
    color: '#999999',
    fontSize: 14,
    textAlign: 'center',
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 15,
    backgroundColor: '#121212',
    borderTopWidth: 1,
    borderTopColor: '#333333',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  disabledButton: {
    backgroundColor: '#666666',
  },
  actionButtonText: {
    marginLeft: 5,
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default ImageRecognitionScreen;