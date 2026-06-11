import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import useStore from '../store/useStore';
import { generateTodaySummary } from '../services/claudeApi';
import ProgressRing from '../components/ProgressRing';
import TaskItem from '../components/TaskItem';

export default function HomeScreen({ navigation }) {
  const { goals, events, dailyPlans, loadGoals, loadEvents, loadDailyPlans, toggleTask, todaySummary, setTodaySummary } = useStore();
  const [refreshing, setRefreshing] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const todayLabel = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [])
  );

  async function loadAll() {
    await Promise.all([loadGoals(), loadEvents()]);
    const goalsData = useStore.getState().goals;
    await Promise.all(goalsData.map(g => loadDailyPlans(g.id)));
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }

  async function fetchSummary() {
    const goalsData = useStore.getState().goals;
    if (goalsData.length === 0) return;
    setSummaryLoading(true);
    try {
      const summary = await generateTodaySummary({ goals: goalsData, todayDate: today });
      setTodaySummary(summary);
    } catch (e) {
      Alert.alert('AI 오류', e.message);
    } finally {
      setSummaryLoading(false);
    }
  }

  // 오늘의 플랜 수집
  const todayTasks = goals.map(goal => {
    const plans = dailyPlans[goal.id] || [];
    const plan = plans.find(p => p.date === today);
    return { goal, plan };
  }).filter(x => x.plan);

  // D-Day 임박 이벤트 (7일 이내)
  const urgentEvents = events.filter(e => {
    const diff = Math.ceil((new Date(e.target_date) - new Date()) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 7;
  }).slice(0, 3);

  const totalProgress = goals.length > 0
    ? Math.round(goals.reduce((a, g) => a + (g.total_progress || 0), 0) / goals.length)
    : 0;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#A29BFE" />}
    >
      {/* 헤더 */}
      <View style={styles.header}>
        <View>
          <Text style={styles.dateLabel}>{todayLabel}</Text>
          <Text style={styles.greeting}>오늘의 대시보드</Text>
        </View>
        <ProgressRing progress={totalProgress} size={64} color="#A29BFE" />
      </View>

      {/* AI 오늘 요약 카드 */}
      <View style={styles.aiCard}>
        <View style={styles.aiCardHeader}>
          <Text style={styles.aiCardTitle}>✨ AI 오늘의 포인트</Text>
          <TouchableOpacity onPress={fetchSummary} disabled={summaryLoading}>
            {summaryLoading
              ? <ActivityIndicator size="small" color="#A29BFE" />
              : <Text style={styles.refreshBtn}>새로고침</Text>}
          </TouchableOpacity>
        </View>
        {todaySummary ? (
          <>
            <Text style={styles.aiTodayFocus}>🎯 {todaySummary.focus}</Text>
            <Text style={styles.aiMotivation}>💬 {todaySummary.motivation}</Text>
          </>
        ) : (
          <Text style={styles.aiEmpty}>
            {goals.length === 0
              ? '목표를 추가하면 AI가 오늘 할 일을 안내해줘요.'
              : '새로고침을 눌러 AI 메시지를 불러오세요.'}
          </Text>
        )}
      </View>

      {/* 오늘 할 일 체크리스트 */}
      <Text style={styles.sectionTitle}>📋 오늘 할 일</Text>
      {todayTasks.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>오늘 예정된 플랜이 없어요.</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Goals')}>
            <Text style={styles.emptyLink}>목표를 추가하고 플랜을 만들어보세요 →</Text>
          </TouchableOpacity>
        </View>
      ) : (
        todayTasks.map(({ goal, plan }) => (
          <View key={goal.id} style={styles.planCard}>
            <View style={styles.planCardHeader}>
              <Text style={styles.planGoalTitle} numberOfLines={1}>🎯 {goal.title}</Text>
              <Text style={styles.planDday}>
                D-{Math.ceil((new Date(goal.deadline_date) - new Date()) / (1000 * 60 * 60 * 24))}
              </Text>
            </View>
            {(plan.tasks || []).map((task, i) => (
              <TaskItem
                key={i}
                task={task}
                onToggle={() => toggleTask(goal.id, plan.id, i)}
              />
            ))}
          </View>
        ))
      )}

      {/* D-Day 임박 */}
      {urgentEvents.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>⏰ 임박한 D-Day</Text>
          {urgentEvents.map(ev => {
            const diff = Math.ceil((new Date(ev.target_date) - new Date()) / (1000 * 60 * 60 * 24));
            return (
              <View key={ev.id} style={styles.miniCard}>
                <Text style={styles.miniTitle}>{ev.title}</Text>
                <Text style={[styles.miniDday, { color: diff <= 3 ? '#FF6B6B' : '#A29BFE' }]}>
                  {diff === 0 ? 'D-Day' : `D-${diff}`}
                </Text>
              </View>
            );
          })}
        </>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12121E', paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 60, paddingBottom: 24 },
  dateLabel: { color: '#888', fontSize: 13, marginBottom: 4 },
  greeting: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  aiCard: { backgroundColor: '#1E1E2E', borderRadius: 20, padding: 18, marginBottom: 24 },
  aiCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  aiCardTitle: { color: '#A29BFE', fontSize: 14, fontWeight: '700' },
  refreshBtn: { color: '#A29BFE', fontSize: 13 },
  aiTodayFocus: { color: '#FFF', fontSize: 14, lineHeight: 22, marginBottom: 8 },
  aiMotivation: { color: '#AAA', fontSize: 13, lineHeight: 20, fontStyle: 'italic' },
  aiEmpty: { color: '#666', fontSize: 13, lineHeight: 20 },
  sectionTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginBottom: 12, marginTop: 8 },
  emptyBox: { backgroundColor: '#1E1E2E', borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 16 },
  emptyText: { color: '#666', fontSize: 14, marginBottom: 8 },
  emptyLink: { color: '#A29BFE', fontSize: 13 },
  planCard: { backgroundColor: '#1E1E2E', borderRadius: 16, padding: 16, marginBottom: 12 },
  planCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  planGoalTitle: { color: '#FFF', fontSize: 14, fontWeight: '700', flex: 1 },
  planDday: { color: '#FF6B6B', fontSize: 13, fontWeight: '700', marginLeft: 8 },
  miniCard: { backgroundColor: '#1E1E2E', borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  miniTitle: { color: '#CCC', fontSize: 14, flex: 1 },
  miniDday: { fontSize: 16, fontWeight: '800' },
});
