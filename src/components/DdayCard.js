import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const CATEGORY_COLORS = {
  exam: '#FF6B6B',
  anniversary: '#FF9FF3',
  work: '#54A0FF',
  travel: '#5F27CD',
  study: '#00D2D3',
  general: '#A29BFE',
};

const CATEGORY_LABELS = {
  exam: '시험',
  anniversary: '기념일',
  work: '업무',
  travel: '여행',
  study: '학습',
  general: '기타',
};

export default function DdayCard({ event, onPress, onLongPress }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(event.target_date);
  target.setHours(0, 0, 0, 0);
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));

  const color = CATEGORY_COLORS[event.category] || CATEGORY_COLORS.general;

  let ddayText;
  if (diff === 0) ddayText = 'D-Day';
  else if (diff > 0) ddayText = `D-${diff}`;
  else ddayText = `D+${Math.abs(diff)}`;

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: color }]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.8}
    >
      <View style={styles.left}>
        <View style={[styles.badge, { backgroundColor: color + '22' }]}>
          <Text style={[styles.badgeText, { color }]}>{CATEGORY_LABELS[event.category] || '기타'}</Text>
        </View>
        <Text style={styles.title} numberOfLines={1}>{event.title}</Text>
        <Text style={styles.date}>{event.target_date.replace(/-/g, '.')}</Text>
      </View>
      <Text style={[styles.dday, { color: diff <= 3 && diff >= 0 ? '#FF6B6B' : color }]}>
        {ddayText}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E1E2E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 4,
  },
  left: { flex: 1 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 6,
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  date: { color: '#888', fontSize: 12 },
  dday: { fontSize: 22, fontWeight: '900', minWidth: 70, textAlign: 'right' },
});
