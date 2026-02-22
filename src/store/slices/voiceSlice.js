import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isListening: false,
  isProcessing: false,
  wakeWordDetected: false,
  lastCommand: '',
  commandHistory: [],
  isSpeaking: false,
  volume: 0.8,
  wakeWord: '你好助手',
  availableWakeWords: ['你好助手', '嘿助手', '开始工作', '唤醒'],
};

export const voiceSlice = createSlice({
  name: 'voice',
  initialState,
  reducers: {
    setIsListening: (state, action) => {
      state.isListening = action.payload;
    },
    setIsProcessing: (state, action) => {
      state.isProcessing = action.payload;
    },
    setWakeWordDetected: (state, action) => {
      state.wakeWordDetected = action.payload;
    },
    setLastCommand: (state, action) => {
      state.lastCommand = action.payload;
      if (action.payload) {
        state.commandHistory.unshift({
          command: action.payload,
          timestamp: new Date().toISOString(),
        });
        // 保持历史记录不超过50条
        if (state.commandHistory.length > 50) {
          state.commandHistory.pop();
        }
      }
    },
    setIsSpeaking: (state, action) => {
      state.isSpeaking = action.payload;
    },
    setVolume: (state, action) => {
      state.volume = action.payload;
    },
    setWakeWord: (state, action) => {
      state.wakeWord = action.payload;
    },
    clearCommandHistory: (state) => {
      state.commandHistory = [];
    },
  },
});

export const {
  setIsListening,
  setIsProcessing,
  setWakeWordDetected,
  setLastCommand,
  setIsSpeaking,
  setVolume,
  setWakeWord,
  clearCommandHistory,
} = voiceSlice.actions;

export default voiceSlice.reducer;