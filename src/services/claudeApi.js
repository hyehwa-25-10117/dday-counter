import Anthropic from '@anthropic-ai/sdk';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_KEY_STORAGE = 'claude_api_key';

export async function getApiKey() {
  return AsyncStorage.getItem(API_KEY_STORAGE);
}

export async function saveApiKey(key) {
  await AsyncStorage.setItem(API_KEY_STORAGE, key);
}

function getClient(apiKey) {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

// 목표 입력 → 일별 플랜 JSON 생성
export async function generateDailyPlan({ title, deadline_date, daily_hours, current_level, category }) {
  const apiKey = await getApiKey();
  if (!apiKey) throw new Error('API 키가 설정되지 않았습니다.');

  const today = new Date().toISOString().split('T')[0];
  const daysLeft = Math.ceil((new Date(deadline_date) - new Date(today)) / (1000 * 60 * 60 * 24));
  const client = getClient(apiKey);

  const prompt = `당신은 학습·업무 계획 전문 AI 비서입니다.
다음 목표에 대해 오늘부터 마감일까지의 일별 실행 플랜을 JSON으로 생성해주세요.

목표: ${title}
카테고리: ${category}
마감일: ${deadline_date} (오늘부터 ${daysLeft}일 남음)
하루 가용 시간: ${daily_hours}시간
현재 수준: ${current_level || '입문'}

규칙:
- 마감 3일 전은 버퍼(복습·점검)로 비워둠
- 각 날의 tasks는 하루 ${daily_hours}시간 분량으로 구성
- tasks는 구체적이고 실행 가능한 항목으로 작성
- 주말·공휴일은 동일하게 처리

반드시 아래 JSON 형식으로만 응답하세요 (다른 설명 없이):
{
  "plans": [
    { "date": "YYYY-MM-DD", "tasks": ["할 일 1", "할 일 2"] },
    ...
  ],
  "summary": "전체 플랜 한 줄 요약"
}`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4000,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('AI 응답 파싱 실패');
  return JSON.parse(jsonMatch[0]);
}

// 오늘 할 일 요약 + 동기부여 메시지 생성
export async function generateTodaySummary({ goals, todayDate }) {
  const apiKey = await getApiKey();
  if (!apiKey) throw new Error('API 키가 설정되지 않았습니다.');
  const client = getClient(apiKey);

  const goalSummaries = goals.map(g => {
    const daysLeft = Math.ceil((new Date(g.deadline_date) - new Date(todayDate)) / (1000 * 60 * 60 * 24));
    return `- ${g.title} (D-${daysLeft}, 진척률 ${Math.round(g.total_progress)}%)`;
  }).join('\n');

  const prompt = `당신은 학습·업무 계획 AI 비서입니다.
오늘 날짜: ${todayDate}

현재 진행 중인 목표:
${goalSummaries}

오늘의 집중 포인트와 짧은 동기부여 메시지를 작성해주세요.

반드시 아래 JSON 형식으로만 응답하세요:
{
  "focus": "오늘 가장 집중해야 할 것 (1문장)",
  "motivation": "동기부여 메시지 (1~2문장, 친근한 말투)"
}`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return { focus: '오늘도 한 걸음씩!', motivation: '꾸준함이 가장 큰 힘이에요.' };
  return JSON.parse(jsonMatch[0]);
}

// 미완료 시 계획 재조정
export async function rebalancePlan({ goalTitle, incompleteTasks, remainingDays, currentPlan }) {
  const apiKey = await getApiKey();
  if (!apiKey) throw new Error('API 키가 설정되지 않았습니다.');
  const client = getClient(apiKey);

  const prompt = `학습 계획 재조정이 필요합니다.

목표: ${goalTitle}
미완료 항목: ${incompleteTasks.join(', ')}
남은 기간: ${remainingDays}일
현재 향후 플랜: ${JSON.stringify(currentPlan.slice(0, 7))}

미완료 항목을 남은 기간에 분산하여 재조정된 플랜을 만들어주세요.

반드시 아래 JSON 형식으로만 응답하세요:
{
  "plans": [
    { "date": "YYYY-MM-DD", "tasks": ["할 일 1", "할 일 2"] }
  ],
  "warning": "경고 메시지 (달성 어려울 경우만, 없으면 null)"
}`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('AI 응답 파싱 실패');
  return JSON.parse(jsonMatch[0]);
}

// 복수 목표 우선순위 추천
export async function recommendPriority({ goals, todayDate, availableHours }) {
  const apiKey = await getApiKey();
  if (!apiKey) throw new Error('API 키가 설정되지 않았습니다.');
  const client = getClient(apiKey);

  const goalList = goals.map(g => {
    const daysLeft = Math.ceil((new Date(g.deadline_date) - new Date(todayDate)) / (1000 * 60 * 60 * 24));
    return `- ${g.title} (카테고리: ${g.category}, D-${daysLeft}, 진척률 ${Math.round(g.total_progress)}%)`;
  }).join('\n');

  const prompt = `오늘의 목표 우선순위를 추천해주세요.

오늘 날짜: ${todayDate}
오늘 가용 시간: ${availableHours}시간
목표 목록:
${goalList}

반드시 아래 JSON 형식으로만 응답하세요:
{
  "priority": ["목표명1", "목표명2"],
  "reason": "우선순위 선정 이유 (1~2문장)",
  "timeAllocation": [{"goal": "목표명", "hours": 1.0}]
}`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('AI 응답 파싱 실패');
  return JSON.parse(jsonMatch[0]);
}
