import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const GameCard = memo(({ game, selectedGame, onSelect, onDelete, isRunning, onPlay }) => {
  // 格式化时间
  const formatTime = (milliseconds) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <TouchableOpacity
      style={styles.gameCard}
      onPress={() => onSelect(game.id === selectedGame ? null : game.id)}
      activeOpacity={0.7}
    >
      <View style={styles.gameCardHeader}>
        <View style={styles.gameInfo}>
          <Text style={styles.gameName}>{game.name}</Text>
          <Text style={styles.gameDetails}>
            {game.operationCount} 个操作 · 总运行时间 {formatTime(game.totalRunTime)}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => onDelete(game.id)}
        >
          <Ionicons name="trash-outline" size={20} color="#F44336" />
        </TouchableOpacity>
      </View>
      
      {game.id === selectedGame && (
        <View style={styles.gameCardExpanded}>
          <TouchableOpacity
            style={[styles.button, styles.playButton]}
            onPress={() => onPlay(game.id)}
            disabled={isRunning}
          >
            <Ionicons name="play" size={20} color="#fff" />
            <Text style={styles.playButtonText}>开始自动播放</Text>
          </TouchableOpacity>
          
          <View style={styles.gameStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>操作数量</Text>
              <Text style={styles.statValue}>{game.operationCount}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>创建时间</Text>
              <Text style={styles.statValue}>
                {new Date(game.createdAt).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>总运行时间</Text>
              <Text style={styles.statValue}>{formatTime(game.totalRunTime)}</Text>
            </View>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
});

GameCard.displayName = 'GameCard';

const styles = StyleSheet.create({
  gameCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  gameCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gameInfo: {
    flex: 1,
  },
  gameName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  gameDetails: {
    fontSize: 12,
    color: '#666',
  },
  deleteButton: {
    padding: 8,
  },
  gameCardExpanded: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
  },
  playButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    marginBottom: 15,
  },
  playButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  gameStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
});

export default GameCard;