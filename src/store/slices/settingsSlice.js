import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  aiName: '助手',
  aiGender: 'neutral',
  relationship: 'friend',
  intimacyLevel: 5,
  voiceId: 'default',
  speechRate: 1.0,
  pitch: 1.0,
  avatarId: 'default',
  notificationFrequency: 'normal',
  autoMessageEnabled: true,
  permissions: {
    microphone: false,
    camera: false,
    storage: false,
    accessibility: false,
    notification: false,
  },
  firewallRules: [],
};

export const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    updateSettings: (state, action) => {
      return { ...state, ...action.payload };
    },
    setAIName: (state, action) => {
      state.aiName = action.payload;
    },
    setAIGender: (state, action) => {
      state.aiGender = action.payload;
    },
    setRelationship: (state, action) => {
      state.relationship = action.payload;
    },
    updateIntimacyLevel: (state, action) => {
      state.intimacyLevel = Math.max(1, Math.min(10, state.intimacyLevel + action.payload));
    },
    setVoiceId: (state, action) => {
      state.voiceId = action.payload;
    },
    setSpeechRate: (state, action) => {
      state.speechRate = Math.max(0.5, Math.min(2.0, action.payload));
    },
    setPitch: (state, action) => {
      state.pitch = Math.max(0.5, Math.min(2.0, action.payload));
    },
    setAvatarId: (state, action) => {
      state.avatarId = action.payload;
    },
    setNotificationFrequency: (state, action) => {
      state.notificationFrequency = action.payload;
    },
    setAutoMessageEnabled: (state, action) => {
      state.autoMessageEnabled = action.payload;
    },
    updatePermissions: (state, action) => {
      state.permissions = { ...state.permissions, ...action.payload };
    },
    addFirewallRule: (state, action) => {
      state.firewallRules.push(action.payload);
    },
    removeFirewallRule: (state, action) => {
      state.firewallRules = state.firewallRules.filter(rule => rule.id !== action.payload);
    },
    loadSettings: (state, action) => {
      return { ...state, ...action.payload };
    },
  },
});

export const {
  updateSettings,
  setAIName,
  setAIGender,
  setRelationship,
  updateIntimacyLevel,
  setVoiceId,
  setSpeechRate,
  setPitch,
  setAvatarId,
  setNotificationFrequency,
  setAutoMessageEnabled,
  updatePermissions,
  addFirewallRule,
  removeFirewallRule,
  loadSettings,
} = settingsSlice.actions;

export default settingsSlice.reducer;