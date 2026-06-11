import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ScrollView,
} from 'react-native';
import { getApiKey, saveApiKey } from '../services/claudeApi';

export default function SettingsScreen() {
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getApiKey().then(k => { if (k) setApiKey(k); });
  }, []);

  async function handleSave() {
    if (!apiKey.trim().startsWith('sk-ant-')) {
      return Alert.alert('오류', 'Claude API 키는 sk-ant- 로 시작해야 합니다.');
    }
    await saveApiKey(apiKey.trim());
    setSaved(true);
    Alert.alert('저장됨', 'API 키가 저장됐습니다.');
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>⚙️ 설정</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Claude API 키</Text>
        <Text style={styles.cardDesc}>
          AI 플랜 생성 기능을 사용하려면 Anthropic의 Claude API 키가 필요합니다.{'\n'}
          console.anthropic.com에서 발급받을 수 있어요.
        </Text>
        <TextInput
          style={styles.input}
          value={apiKey}
          onChangeText={t => { setApiKey(t); setSaved(false); }}
          placeholder="sk-ant-..."
          placeholderTextColor="#555"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>{saved ? '✓ 저장됨' : 'API 키 저장'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>앱 정보</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>버전</Text>
          <Text style={styles.infoValue}>3.0.0</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>AI 모델</Text>
          <Text style={styles.infoValue}>Claude Sonnet 4.6</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>플랫폼</Text>
          <Text style={styles.infoValue}>iOS / Android (Expo)</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>사용 방법</Text>
        <Text style={styles.guideText}>
          1. API 키를 위에 입력하고 저장하세요.{'\n'}
          2. 목표 탭에서 목표를 추가하세요.{'\n'}
          3. 마감일과 하루 가용 시간을 입력하면{'\n'}
          {'   '}Claude가 일별 플랜을 자동으로 생성합니다.{'\n'}
          4. 홈 탭에서 오늘 할 일을 체크하세요.{'\n'}
          5. 못 한 항목이 있으면 목표 상세 화면에서{'\n'}
          {'   '}"오늘 못 했어요" 버튼으로 자동 재조정하세요.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12121E', paddingHorizontal: 20 },
  title: { color: '#FFF', fontSize: 24, fontWeight: '800', paddingTop: 60, paddingBottom: 24 },
  card: { backgroundColor: '#1E1E2E', borderRadius: 18, padding: 20, marginBottom: 16 },
  cardTitle: { color: '#FFF', fontSize: 16, fontWeight: '700', marginBottom: 8 },
  cardDesc: { color: '#888', fontSize: 13, lineHeight: 20, marginBottom: 16 },
  input: { backgroundColor: '#2A2A3E', color: '#FFF', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, marginBottom: 12 },
  saveBtn: { backgroundColor: '#A29BFE', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#2A2A3E' },
  infoLabel: { color: '#888', fontSize: 14 },
  infoValue: { color: '#CCC', fontSize: 14 },
  guideText: { color: '#AAA', fontSize: 13, lineHeight: 22 },
});
