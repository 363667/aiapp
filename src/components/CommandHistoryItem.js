import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const CommandHistoryItem = memo(({ item }) => {
  return (
    <View style={styles.historyItem}>
      <View style={styles.historyItemLeft}>
        <Ionicons
          name={item.success ? 'checkmark-circle' : 'close-circle'}
          size={20}
          color={item.success ? '#4CAF50' : '#F44336'}
        />
        <Text style={styles.historyCommand} numberOfLines={1}>
          {item.command}
        </Text>
      </View>
      <Text style={styles.historyTime}>
        {new Date(item.timestamp).toLocaleTimeString()}
      </Text>
    </View>
  );
});

CommandHistoryItem.displayName = 'CommandHistoryItem';

const styles = StyleSheet.create({
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  historyItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  historyCommand: {
    fontSize: 14,
    color: '#333',
    marginLeft: 10,
    flex: 1,
  },
  historyTime: {
    fontSize: 12,
    color: '#666',
  },
});

export default CommandHistoryItem;