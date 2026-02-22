import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const OperationItem = memo(({ operation }) => {
  // 获取操作图标
  const getOperationIcon = (type) => {
    switch (type) {
      case 'tap':
        return 'tap';
      case 'swipe':
        return 'swipe';
      case 'long_press':
        return 'time';
      default:
        return 'help-circle';
    }
  };

  return (
    <View style={styles.operationItem}>
      <View style={styles.operationIcon}>
        <Ionicons
          name={getOperationIcon(operation.type)}
          size={16}
          color="#007AFF"
        />
      </View>
      <View style={styles.operationInfo}>
        <Text style={styles.operationType}>
          {operation.type === 'tap' ? '点击' :
           operation.type === 'swipe' ? '滑动' : '长按'}
        </Text>
        <Text style={styles.operationDetails}>
          {operation.type === 'tap'
            ? `坐标: (${Math.round(operation.x)}, ${Math.round(operation.y)})`
            : operation.type === 'swipe'
            ? `从 (${Math.round(operation.fromX)}, ${Math.round(operation.fromY)}) 到 (${Math.round(operation.toX)}, ${Math.round(operation.toY)})`
            : `坐标: (${Math.round(operation.x)}, ${Math.round(operation.y)}), 持续: ${operation.duration}ms`}
        </Text>
      </View>
      <Text style={styles.operationTime}>
        {Math.round(operation.timestamp / 1000)}s
      </Text>
    </View>
  );
});

OperationItem.displayName = 'OperationItem';

const styles = StyleSheet.create({
  operationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  operationIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  operationInfo: {
    flex: 1,
  },
  operationType: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  operationDetails: {
    fontSize: 12,
    color: '#666',
  },
  operationTime: {
    fontSize: 12,
    color: '#999',
    marginLeft: 10,
  },
});

export default OperationItem;