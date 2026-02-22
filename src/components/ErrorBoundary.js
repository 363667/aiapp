import React, { Component } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    // 更新状态，下次渲染时显示降级UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // 捕获错误信息
    this.setState({ errorInfo });
    
    // 记录错误日志
    const errorMessage = error?.message || '未知错误';
    const componentStack = errorInfo?.componentStack || '';
    
    console.error('ErrorBoundary捕获到错误:', error, errorInfo);
    
    // 记录到Redux日志
    store.dispatch(addLog({
      level: 'error',
      message: `组件错误: ${errorMessage}`,
      source: 'ErrorBoundary',
      details: {
        error: errorMessage,
        stack: error?.stack,
        componentStack,
      },
    }));
    
    // 这里可以添加更多的错误处理逻辑，例如发送错误报告到服务器
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      // 自定义错误界面
      return (
        <View style={styles.container}>
          <Ionicons name="alert-circle" size={64} color="#F44336" />
          <Text style={styles.errorTitle}>应用遇到了问题</Text>
          <Text style={styles.errorMessage}>
            {this.state.error?.message || '发生了未知错误'}
          </Text>
          <Text style={styles.errorHint}>点击下方按钮尝试恢复</Text>
          <TouchableOpacity style={styles.resetButton} onPress={this.handleReset}>
            <Text style={styles.resetButtonText}>恢复</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // 正常情况下，渲染子组件
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  errorHint: {
    fontSize: 14,
    color: '#999',
    marginBottom: 30,
  },
  resetButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ErrorBoundary;
