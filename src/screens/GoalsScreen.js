import React, { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, TextInput, Modal, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import useStore from '../store/useStore';
import ProgressRing from '../components/ProgressRing';
import { generateDailyPlan } from '../services/claudeApi';
import DateTimePicker from '@react-native-community/datetimepicker';

const CATEGORIES = [
  { value: 'study', label: '학습' },
  { value: 'work', label: '업무' },
  { value: 'exam', label: '시험' },
  { value: 'project', label: '프로젝트' },
];

const EMPTY_FORM = {
  title: '',
  category: 'study',
  deadline_date: (() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  })(),
  daily_hours: '2',
  current_level: '',
};

export default function GoalsScreen({ navigation }) {
  const { goals, loadGoals, addGoal, deleteGoal, saveDailyPlans, loadDailyPlans } = useStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPicker, setShowPicker] = useState(false);
  const [generating, setGenerating] = useState(false);

  useFocusEffect(useCallback(() => { loadGoals(); }, []));

  function openAdd() {
    setForm(EMPTY_FORM);
    setModalVisible(true);
  }

  async function handleSave() {
    if (!form.title.trim()) return Alert.alert('오류', '목표명을 입력하세요.');
    const hours = parseFloat(form.daily_hours);
    if (isNaN(hours) || hours <= 0) return Alert.alert('오류', '가용 시간을 올바르게 입력하세요.');

    setGenerating(true);
    try {
      const goalId = await addGoal({
        title: form.title.trim(),
        category: form.category,
        deadline_date: form.deadline_date,
        daily_hours: hours,
        current_level: form.current_level.trim(),
      });

      // Claude로 플랜 자동 생성
      try {
        const result = await generateDailyPlan({
          title: form.title.trim(),
          deadline_date: form.deadline_date,
          daily_hours: hours,
          current_level: form.current_level.trim(),
          category: form.category,
        });

        if (result.plans && result.plans.length > 0) {
          await saveDailyPlans(goalId, result.plans);
          Alert.alert('✅ 완료', `플랜이 생성됐어요!\n${result.summary || ''}`);
        }
      } catch (aiErr) {
        Alert.alert('목표 추가됨', `AI 플랜 생성 실패: ${aiErr.message}\n설정에서 API 키를 확인해주세요.`);
      }

      setModalVisible(false);
      await loadGoals();
    } catch (e) {
      Alert.alert('오류', e.message);
    } finally {
      setGenerating(false);
    }
  }

  function confirmDelete(id, title) {
    Alert.alert('삭제', `'${title}' 목표와 플랜을 삭제할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteGoal(id) },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🎯 목표 & 플랜</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>+ 목표 추가</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {goals.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>목표가 없어요.</Text>
            <Text style={styles.emptyHint}>목표를 추가하면 Claude가 일별 플랜을 자동으로 만들어줍니다.</Text>
          </View>
        ) : (
          goals.map(goal => {
            const daysLeft = Math.ceil((new Date(goal.deadline_date) - new Date()) / (1000 * 60 * 60 * 24));
            return (
              <TouchableOpacity
                key={goal.id}
                style={styles.goalCard}
                onPress={() => navigation.navigate('GoalDetail', { goalId: goal.id })}
                onLongPress={() => confirmDelete(goal.id, goal.title)}
                activeOpacity={0.85}
              >
                <View style={styles.goalLeft}>
                  <Text style={styles.goalCategory}>{CATEGORIES.find(c => c.value === goal.category)?.label || goal.category}</Text>
                  <Text style={styles.goalTitle} numberOfLines={2}>{goal.title}</Text>
                  <Text style={styles.goalDate}>마감: {goal.deadline_date} (D-{Math.max(0, daysLeft)})</Text>
                  <Text style={styles.goalHours}>하루 {goal.daily_hours}시간</Text>
                </View>
                <ProgressRing progress={goal.total_progress || 0} size={68} color="#A29BFE" />
              </TouchableOpacity>
            );
          })
        )}
        <View style={{ height: 32 }} />
      </ScrollView>

      {/* 목표 추가 모달 */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>새 목표 추가</Text>
              <Text style={styles.modalSubtitle}>목표를 입력하면 Claude가 일별 플랜을 자동 생성합니다.</Text>

              <Text style={styles.label}>목표명</Text>
              <TextInput
                style={styles.input}
                value={form.title}
                onChangeText={t => setForm(f => ({ ...f, title: t }))}
                placeholder="예: 정보처리기사 합격"
                placeholderTextColor="#555"
              />

              <Text style={styles.label}>카테고리</Text>
              <View style={styles.catRow}>
                {CATEGORIES.map(c => (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.catBtn, form.category === c.value && styles.catBtnActive]}
                    onPress={() => setForm(f => ({ ...f, category: c.value }))}
                  >
                    <Text style={[styles.catText, form.category === c.value && styles.catTextActive]}>{c.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>마감일</Text>
              <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker(true)}>
                <Text style={styles.dateBtnText}>{form.deadline_date}</Text>
              </TouchableOpacity>
              {showPicker && (
                <DateTimePicker
                  value={new Date(form.deadline_date)}
                  mode="date"
                  display="spinner"
                  onChange={(e, date) => {
                    setShowPicker(false);
                    if (date) setForm(f => ({ ...f, deadline_date: date.toISOString().split('T')[0] }));
                  }}
                />
              )}

              <Text style={styles.label}>하루 가용 시간 (시간)</Text>
              <TextInput
                style={styles.input}
                value={form.daily_hours}
                onChangeText={t => setForm(f => ({ ...f, daily_hours: t }))}
                keyboardType="numeric"
                placeholder="예: 2"
                placeholderTextColor="#555"
              />

              <Text style={styles.label}>현재 수준 (선택)</Text>
              <TextInput
                style={styles.input}
                value={form.current_level}
                onChangeText={t => setForm(f => ({ ...f, current_level: t }))}
                placeholder="예: 완전 입문, 기본 개념 알고 있음"
                placeholderTextColor="#555"
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)} disabled={generating}>
                  <Text style={styles.cancelBtnText}>취소</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={generating}>
                  {generating
                    ? <ActivityIndicator color="#FFF" />
                    : <Text style={styles.saveBtnText}>AI 플랜 생성</Text>}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12121E', paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 60, paddingBottom: 24 },
  title: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  addBtn: { backgroundColor: '#A29BFE', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  addBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 20 },
  emptyText: { color: '#666', fontSize: 16, marginBottom: 8 },
  emptyHint: { color: '#444', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  goalCard: { backgroundColor: '#1E1E2E', borderRadius: 18, padding: 18, marginBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalLeft: { flex: 1, marginRight: 12 },
  goalCategory: { color: '#A29BFE', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  goalTitle: { color: '#FFF', fontSize: 16, fontWeight: '700', marginBottom: 6 },
  goalDate: { color: '#888', fontSize: 12, marginBottom: 2 },
  goalHours: { color: '#666', fontSize: 11 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#1E1E2E', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: '95%' },
  modalTitle: { color: '#FFF', fontSize: 20, fontWeight: '800', marginBottom: 4 },
  modalSubtitle: { color: '#666', fontSize: 13, marginBottom: 16 },
  label: { color: '#AAA', fontSize: 13, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#2A2A3E', color: '#FFF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  dateBtn: { backgroundColor: '#2A2A3E', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13 },
  dateBtnText: { color: '#FFF', fontSize: 15 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#2A2A3E', marginRight: 8, marginBottom: 8 },
  catBtnActive: { backgroundColor: '#A29BFE' },
  catText: { color: '#888', fontSize: 13, fontWeight: '600' },
  catTextActive: { color: '#FFF' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#2A2A3E', alignItems: 'center' },
  cancelBtnText: { color: '#888', fontSize: 15, fontWeight: '600' },
  saveBtn: { flex: 2, paddingVertical: 14, borderRadius: 14, backgroundColor: '#A29BFE', alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
