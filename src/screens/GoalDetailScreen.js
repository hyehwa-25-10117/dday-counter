import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import useStore from '../store/useStore';
import TaskItem from '../components/TaskItem';
import ProgressRing from '../components/ProgressRing';
import { rebalancePlan, recommendPriority } from '../services/claudeApi';

export default function GoalDetailScreen({ route }) {
  const { goalId } = route.params;
  const { goals, dailyPlans, loadDailyPlans, saveDailyPlans, toggleTask, loadGoals } = useStore();
  const goal = goals.find(g => g.id === goalId);
  const plans = dailyPlans[goalId] || [];
  const [rebalancing, setRebalancing] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState(0);

  useFocusEffect(useCallback(() => {
    loadDailyPlans(goalId);
    loadGoals();
  }, [goalId]));

  if (!goal) return <View style={styles.container}><Text style={{ color: '#FFF' }}>목표를 찾을 수 없습니다.</Text></View>;

  const today = new Date().toISOString().split('T')[0];
  const daysLeft = Math.ceil((new Date(goal.deadline_date) - new Date()) / (1000 * 60 * 60 * 24));

  // 이번 주 플랜
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + selectedWeek * 7);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d.toISOString().split('T')[0];
  });

  const todayPlan = plans.find(p => p.date === today);
  const incompleteTasks = todayPlan
    ? (todayPlan.tasks || []).filter(t => !(typeof t === 'object' ? t.done : false)).map(t => typeof t === 'object' ? t.text : t)
    : [];

  async function handleRebalance() {
    if (incompleteTasks.length === 0) {
      return Alert.alert('알림', '오늘 완료 못 한 항목이 없어요!');
    }
    setRebalancing(true);
    try {
      const futurePlans = plans.filter(p => p.date > today);
      const result = await rebalancePlan({
        goalTitle: goal.title,
        incompleteTasks,
        remainingDays: daysLeft,
        currentPlan: futurePlans.map(p => ({ date: p.date, tasks: p.tasks })),
      });
      if (result.warning) {
        Alert.alert('⚠️ 경고', result.warning);
      }
      const pastPlans = plans.filter(p => p.date <= today);
      await saveDailyPlans(goalId, [...pastPlans, ...result.plans]);
      Alert.alert('✅ 재조정 완료', '플랜이 업데이트 됐어요!');
    } catch (e) {
      Alert.alert('오류', e.message);
    } finally {
      setRebalancing(false);
    }
  }

  const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 목표 헤더 */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.category}>{goal.category}</Text>
          <Text style={styles.goalTitle}>{goal.title}</Text>
          <Text style={styles.deadline}>마감: {goal.deadline_date}  |  D-{Math.max(0, daysLeft)}</Text>
          <Text style={styles.hours}>하루 {goal.daily_hours}시간 목표</Text>
        </View>
        <ProgressRing progress={goal.total_progress || 0} size={80} color="#A29BFE" />
      </View>

      {/* 오늘 할 일 + 재조정 */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>오늘 ({today})</Text>
          <TouchableOpacity
            style={[styles.rebalanceBtn, rebalancing && { opacity: 0.6 }]}
            onPress={handleRebalance}
            disabled={rebalancing}
          >
            {rebalancing
              ? <ActivityIndicator size="small" color="#FFF" />
              : <Text style={styles.rebalanceBtnText}>오늘 못 했어요 🔄</Text>}
          </TouchableOpacity>
        </View>
        {todayPlan ? (
          (todayPlan.tasks || []).map((task, i) => (
            <TaskItem key={i} task={task} onToggle={() => toggleTask(goalId, todayPlan.id, i)} />
          ))
        ) : (
          <Text style={styles.noPlan}>오늘 예정된 플랜이 없어요.</Text>
        )}
      </View>

      {/* 주간 캘린더 뷰 */}
      <View style={styles.section}>
        <View style={styles.weekNav}>
          <TouchableOpacity onPress={() => setSelectedWeek(w => w - 1)}>
            <Text style={styles.weekNavBtn}>‹ 이전 주</Text>
          </TouchableOpacity>
          <Text style={styles.weekLabel}>
            {selectedWeek === 0 ? '이번 주' : selectedWeek > 0 ? `+${selectedWeek}주` : `${selectedWeek}주`}
          </Text>
          <TouchableOpacity onPress={() => setSelectedWeek(w => w + 1)}>
            <Text style={styles.weekNavBtn}>다음 주 ›</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.weekRow}>
          {weekDays.map((date, i) => {
            const plan = plans.find(p => p.date === date);
            const isToday = date === today;
            const taskCount = plan ? (plan.tasks || []).length : 0;
            const doneCount = plan ? (plan.tasks || []).filter(t => typeof t === 'object' && t.done).length : 0;
            return (
              <View key={date} style={[styles.dayBox, isToday && styles.dayBoxToday]}>
                <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>{DAY_LABELS[i]}</Text>
                <Text style={styles.dayDate}>{date.slice(8)}</Text>
                {taskCount > 0 ? (
                  <View style={styles.dayDot}>
                    <Text style={styles.dayDotText}>{doneCount}/{taskCount}</Text>
                  </View>
                ) : (
                  <View style={styles.dayDotEmpty} />
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* 전체 플랜 미리보기 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>전체 플랜</Text>
        {plans.filter(p => p.date >= today).slice(0, 14).map(plan => (
          <View key={plan.id} style={[styles.planRow, plan.date === today && styles.planRowToday]}>
            <Text style={styles.planDate}>{plan.date.slice(5).replace('-', '/')}</Text>
            <View style={{ flex: 1 }}>
              {(plan.tasks || []).slice(0, 2).map((t, i) => (
                <Text key={i} style={[styles.planTask, typeof t === 'object' && t.done && styles.planTaskDone]} numberOfLines={1}>
                  {typeof t === 'object' ? t.text : t}
                </Text>
              ))}
              {(plan.tasks || []).length > 2 && (
                <Text style={styles.planMore}>+{(plan.tasks || []).length - 2}개 더</Text>
              )}
            </View>
          </View>
        ))}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12121E', paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 60, paddingBottom: 24 },
  headerLeft: { flex: 1, marginRight: 12 },
  category: { color: '#A29BFE', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  goalTitle: { color: '#FFF', fontSize: 22, fontWeight: '800', lineHeight: 30, marginBottom: 8 },
  deadline: { color: '#888', fontSize: 13, marginBottom: 4 },
  hours: { color: '#666', fontSize: 12 },
  section: { backgroundColor: '#1E1E2E', borderRadius: 18, padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  rebalanceBtn: { backgroundColor: '#FF6B6B', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  rebalanceBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  noPlan: { color: '#666', fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  weekNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  weekNavBtn: { color: '#A29BFE', fontSize: 14 },
  weekLabel: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayBox: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, marginHorizontal: 1 },
  dayBoxToday: { backgroundColor: '#A29BFE22' },
  dayLabel: { color: '#888', fontSize: 11, marginBottom: 2 },
  dayLabelToday: { color: '#A29BFE', fontWeight: '700' },
  dayDate: { color: '#CCC', fontSize: 13, fontWeight: '600', marginBottom: 4 },
  dayDot: { backgroundColor: '#A29BFE', borderRadius: 8, paddingHorizontal: 4, paddingVertical: 2 },
  dayDotText: { color: '#FFF', fontSize: 9, fontWeight: '700' },
  dayDotEmpty: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#333' },
  planRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#2A2A3E' },
  planRowToday: { backgroundColor: '#A29BFE11', borderRadius: 8, paddingHorizontal: 8 },
  planDate: { color: '#A29BFE', fontSize: 12, fontWeight: '700', width: 40, marginRight: 10, paddingTop: 2 },
  planTask: { color: '#CCC', fontSize: 13, lineHeight: 20 },
  planTaskDone: { color: '#555', textDecorationLine: 'line-through' },
  planMore: { color: '#666', fontSize: 11, marginTop: 2 },
});
