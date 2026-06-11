import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function TaskItem({ task, onToggle }) {
  const isObj = typeof task === 'object';
  const text = isObj ? task.text : task;
  const done = isObj ? task.done : false;

  return (
    <TouchableOpacity style={styles.row} onPress={onToggle} activeOpacity={0.7}>
      <View style={[styles.check, done && styles.checkDone]}>
        {done && <Text style={styles.checkMark}>✓</Text>}
      </View>
      <Text style={[styles.text, done && styles.textDone]} numberOfLines={2}>{text}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A3E',
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#A29BFE',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: '#A29BFE', borderColor: '#A29BFE' },
  checkMark: { color: '#fff', fontSize: 13, fontWeight: '900' },
  text: { flex: 1, color: '#DDD', fontSize: 14, lineHeight: 20 },
  textDone: { color: '#555', textDecorationLine: 'line-through' },
});
