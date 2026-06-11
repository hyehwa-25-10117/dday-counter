import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Alert, TextInput, Modal, ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import useStore from '../store/useStore';
import DdayCard from '../components/DdayCard';
import DateTimePicker from '@react-native-community/datetimepicker';

const CATEGORIES = [
  { value: 'exam', label: '시험' },
  { value: 'anniversary', label: '기념일' },
  { value: 'work', label: '업무' },
  { value: 'travel', label: '여행' },
  { value: 'study', label: '학습' },
  { value: 'general', label: '기타' },
];

const EMPTY = { title: '', target_date: new Date().toISOString().split('T')[0], category: 'general', memo: '' };

export default function DdayScreen() {
  const { events, loadEvents, addEvent, updateEvent, deleteEvent } = useStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [showPicker, setShowPicker] = useState(false);

  useFocusEffect(useCallback(() => { loadEvents(); }, []));

  function openAdd() {
    setEditing(null);
    setForm(EMPTY);
    setModalVisible(true);
  }

  function openEdit(event) {
    setEditing(event);
    setForm({ title: event.title, target_date: event.target_date, category: event.category, memo: event.memo || '' });
    setModalVisible(true);
  }

  async function handleSave() {
    if (!form.title.trim()) return Alert.alert('오류', '제목을 입력하세요.');
    if (editing) {
      await updateEvent(editing.id, form);
    } else {
      await addEvent(form);
    }
    setModalVisible(false);
  }

  function confirmDelete(id) {
    Alert.alert('삭제', '이 이벤트를 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => deleteEvent(id) },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📅 D-Day</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Text style={styles.addBtnText}>+ 추가</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={events}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => (
          <DdayCard
            event={item}
            onPress={() => openEdit(item)}
            onLongPress={() => confirmDelete(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>등록된 D-Day가 없어요.</Text>
            <Text style={styles.emptyHint}>+ 추가 버튼으로 새 이벤트를 만드세요.</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 32 }}
      />

      {/* 추가/편집 모달 */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>{editing ? '이벤트 수정' : '새 D-Day 추가'}</Text>

              <Text style={styles.label}>제목</Text>
              <TextInput
                style={styles.input}
                value={form.title}
                onChangeText={t => setForm(f => ({ ...f, title: t }))}
                placeholder="예: 수능, 프로젝트 마감"
                placeholderTextColor="#555"
              />

              <Text style={styles.label}>날짜</Text>
              <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker(true)}>
                <Text style={styles.dateBtnText}>{form.target_date}</Text>
              </TouchableOpacity>
              {showPicker && (
                <DateTimePicker
                  value={new Date(form.target_date)}
                  mode="date"
                  display="spinner"
                  onChange={(e, date) => {
                    setShowPicker(false);
                    if (date) setForm(f => ({ ...f, target_date: date.toISOString().split('T')[0] }));
                  }}
                />
              )}

              <Text style={styles.label}>카테고리</Text>
              <View style={styles.categoryRow}>
                {CATEGORIES.map(c => (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.catBtn, form.category === c.value && styles.catBtnActive]}
                    onPress={() => setForm(f => ({ ...f, category: c.value }))}
                  >
                    <Text style={[styles.catBtnText, form.category === c.value && styles.catBtnTextActive]}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>메모 (선택)</Text>
              <TextInput
                style={[styles.input, { height: 72 }]}
                value={form.memo}
                onChangeText={t => setForm(f => ({ ...f, memo: t }))}
                placeholder="메모를 입력하세요"
                placeholderTextColor="#555"
                multiline
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                  <Text style={styles.cancelBtnText}>취소</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveBtnText}>저장</Text>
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
  addBtn: { backgroundColor: '#A29BFE', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  addBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  emptyBox: { alignItems: 'center', paddingTop: 80 },
  emptyText: { color: '#666', fontSize: 16, marginBottom: 8 },
  emptyHint: { color: '#444', fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#1E1E2E', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: '90%' },
  modalTitle: { color: '#FFF', fontSize: 20, fontWeight: '800', marginBottom: 20 },
  label: { color: '#AAA', fontSize: 13, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#2A2A3E', color: '#FFF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  dateBtn: { backgroundColor: '#2A2A3E', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13 },
  dateBtnText: { color: '#FFF', fontSize: 15 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  catBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#2A2A3E', marginRight: 8, marginBottom: 8 },
  catBtnActive: { backgroundColor: '#A29BFE' },
  catBtnText: { color: '#888', fontSize: 13, fontWeight: '600' },
  catBtnTextActive: { color: '#FFF' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#2A2A3E', alignItems: 'center' },
  cancelBtnText: { color: '#888', fontSize: 15, fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#A29BFE', alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
