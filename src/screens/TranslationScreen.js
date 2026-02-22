import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { translationService } from '../services';

export default function TranslationScreen({ navigation }) {
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('auto');
  const [targetLanguage, setTargetLanguage] = useState('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [pickerType, setPickerType] = useState('source'); // 'source' or 'target'
  const [languages, setLanguages] = useState([]);
  const [translationHistory, setTranslationHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    // 初始化翻译服务
    initTranslationService();
  }, []);

  useEffect(() => {
    // 实时翻译
    if (sourceText.trim()) {
      handleTranslate();
    } else {
      setTranslatedText('');
    }
  }, [sourceText, sourceLanguage, targetLanguage]);

  const initTranslationService = async () => {
    try {
      // 获取支持的语言列表
      const supportedLanguages = translationService.getSupportedLanguages();
      setLanguages(supportedLanguages);

      // 获取默认语言设置
      const defaultLanguages = translationService.getDefaultLanguages();
      setSourceLanguage(defaultLanguages.sourceLanguage);
      setTargetLanguage(defaultLanguages.targetLanguage);

      // 获取翻译历史
      const history = translationService.getTranslationHistory();
      setTranslationHistory(history);
    } catch (error) {
      console.error('初始化翻译服务失败:', error);
    }
  };

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;

    try {
      setIsTranslating(true);
      
      const result = await translationService.translateText(
        sourceText,
        sourceLanguage,
        targetLanguage
      );

      if (result.success) {
        setTranslatedText(result.translation);
        
        // 更新翻译历史
        const history = translationService.getTranslationHistory();
        setTranslationHistory(history);
      }
    } catch (error) {
      console.error('翻译失败:', error);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleLanguageSelect = (languageCode) => {
    if (pickerType === 'source') {
      setSourceLanguage(languageCode);
      translationService.setDefaultSourceLanguage(languageCode);
    } else {
      setTargetLanguage(languageCode);
      translationService.setDefaultTargetLanguage(languageCode);
    }
    setShowLanguagePicker(false);
  };

  const handleSwapLanguages = () => {
    const temp = sourceLanguage;
    setSourceLanguage(targetLanguage);
    setTargetLanguage(temp);
    translationService.setDefaultSourceLanguage(targetLanguage);
    translationService.setDefaultTargetLanguage(temp);
  };

  const handleClearText = () => {
    setSourceText('');
    setTranslatedText('');
  };

  const handleClearHistory = async () => {
    const result = await translationService.clearTranslationHistory();
    if (result.success) {
      setTranslationHistory([]);
    }
  };

  const handleHistoryItemPress = (item) => {
    setSourceText(item.sourceText);
    setSourceLanguage(item.sourceLanguage);
    setTargetLanguage(item.targetLanguage);
    setTranslatedText(item.translatedText);
    setShowHistory(false);
  };

  const renderLanguageItem = ({ item }) => (
    <TouchableOpacity
      style={styles.languageItem}
      onPress={() => handleLanguageSelect(item.code)}
    >
      <Text style={[
        styles.languageText,
        (pickerType === 'source' ? sourceLanguage : targetLanguage) === item.code && styles.selectedLanguageText
      ]}>
        {item.name}
      </Text>
      {((pickerType === 'source' ? sourceLanguage : targetLanguage) === item.code) && (
        <Ionicons name="checkmark" size={20} color="#007AFF" />
      )}
    </TouchableOpacity>
  );

  const renderHistoryItem = ({ item }) => (
    <TouchableOpacity
      style={styles.historyItem}
      onPress={() => handleHistoryItemPress(item)}
    >
      <View style={styles.historyItemHeader}>
        <Text style={styles.historyItemLanguage}>
          {languages.find(l => l.code === item.sourceLanguage)?.name || item.sourceLanguage} → {languages.find(l => l.code === item.targetLanguage)?.name || item.targetLanguage}
        </Text>
        <Text style={styles.historyItemTime}>
          {new Date(item.timestamp).toLocaleString()}
        </Text>
      </View>
      <Text style={styles.historyItemSource} numberOfLines={2}>
        {item.sourceText}
      </Text>
      <Text style={styles.historyItemTranslation} numberOfLines={2}>
        {item.translatedText}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>实时翻译</Text>
        <TouchableOpacity
          style={styles.historyButton}
          onPress={() => setShowHistory(!showHistory)}
        >
          <Ionicons name="time-outline" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* 语言选择栏 */}
        <View style={styles.languageBar}>
          <TouchableOpacity
            style={styles.languageButton}
            onPress={() => {
              setPickerType('source');
              setShowLanguagePicker(true);
            }}
          >
            <Text style={styles.languageButtonText}>
              {languages.find(l => l.code === sourceLanguage)?.name || sourceLanguage}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#666" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.swapButton}
            onPress={handleSwapLanguages}
          >
            <Ionicons name="swap-horizontal" size={20} color="#007AFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.languageButton}
            onPress={() => {
              setPickerType('target');
              setShowLanguagePicker(true);
            }}
          >
            <Text style={styles.languageButtonText}>
              {languages.find(l => l.code === targetLanguage)?.name || targetLanguage}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#666" />
          </TouchableOpacity>
        </View>

        {/* 翻译输入区域 */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="请输入要翻译的文本..."
            value={sourceText}
            onChangeText={setSourceText}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
          {sourceText.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={handleClearText}
            >
              <Ionicons name="close-circle" size={24} color="#999" />
            </TouchableOpacity>
          )}
        </View>

        {/* 翻译结果区域 */}
        <View style={styles.outputContainer}>
          <View style={styles.outputHeader}>
            <Text style={styles.outputHeaderText}>翻译结果</Text>
          </View>
          {isTranslating ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>翻译中...</Text>
            </View>
          ) : (
            <Text style={styles.outputText}>{translatedText || '翻译结果将显示在这里'}</Text>
          )}
        </View>
      </ScrollView>

      {/* 语言选择器模态框 */}
      {showLanguagePicker && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                选择{pickerType === 'source' ? '源' : '目标'}语言
              </Text>
              <TouchableOpacity onPress={() => setShowLanguagePicker(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={languages}
              keyExtractor={(item) => item.code}
              renderItem={renderLanguageItem}
            />
          </View>
        </View>
      )}

      {/* 历史记录模态框 */}
      {showHistory && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>翻译历史</Text>
              <View style={styles.modalHeaderRight}>
                {translationHistory.length > 0 && (
                  <TouchableOpacity onPress={handleClearHistory}>
                    <Text style={styles.clearHistoryButton}>清除</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setShowHistory(false)}>
                  <Ionicons name="close" size={24} color="#333" />
                </TouchableOpacity>
              </View>
            </View>
            {translationHistory.length > 0 ? (
              <FlatList
                data={translationHistory}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderHistoryItem}
              />
            ) : (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyHistoryText}>暂无翻译历史</Text>
              </View>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  historyButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  languageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  languageButtonText: {
    fontSize: 14,
    color: '#333',
    marginRight: 5,
  },
  swapButton: {
    padding: 8,
  },
  inputContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 10,
    position: 'relative',
  },
  input: {
    fontSize: 16,
    color: '#333',
    minHeight: 120,
  },
  clearButton: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  outputContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 20,
  },
  outputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  outputHeaderText: {
    fontSize: 14,
    color: '#666',
  },
  outputText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '80%',
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  clearHistoryButton: {
    fontSize: 14,
    color: '#F44336',
    marginRight: 15,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  languageText: {
    fontSize: 14,
    color: '#333',
  },
  selectedLanguageText: {
    color: '#007AFF',
    fontWeight: '500',
  },
  historyItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  historyItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  historyItemLanguage: {
    fontSize: 12,
    color: '#666',
  },
  historyItemTime: {
    fontSize: 11,
    color: '#999',
  },
  historyItemSource: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  historyItemTranslation: {
    fontSize: 14,
    color: '#007AFF',
  },
  emptyHistory: {
    padding: 40,
    alignItems: 'center',
  },
  emptyHistoryText: {
    fontSize: 14,
    color: '#999',
  },
});