import { configureStore } from '@reduxjs/toolkit';
import voiceReducer from './slices/voiceSlice';
import settingsReducer from './slices/settingsSlice';
import gameReducer from './slices/gameSlice';
import syncReducer from './slices/syncSlice';
import devReducer from './slices/devSlice';

export const store = configureStore({
  reducer: {
    voice: voiceReducer,
    settings: settingsReducer,
    game: gameReducer,
    sync: syncReducer,
    dev: devReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;