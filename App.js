import React, { useEffect, useRef, useState } from 'react';
import { AppState, Alert, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import WorkScreen from './src/screens/WorkScreen';
import HoursScreen from './src/screens/HoursScreen';
import AgendaScreen from './src/screens/AgendaScreen';
import EarningsScreen from './src/screens/EarningsScreen';
import { Card, Button, s } from './src/ui';
import { listVersions, listSessions, listProjects, recordPunch } from './src/storage';
import { versionForDate } from './src/rules.mjs';
import { clock, dateKey, dailyTotals, displayDate, elapsed, hours } from './src/tracking.mjs';
const tabs = [['ponto', 'Ponto', '◷'], ['horas', 'Horas', '≡'], ['agenda', 'Agenda', '▦'], ['ganhos', 'Ganhos', '$'], ['trabalho', 'Meu Trabalho', '⚙']];
const names = { start: 'Entrada', break: 'Início do intervalo', resume: 'Retorno do intervalo', finish: 'Saída' };
export default function App() {
  const [tab, setTab] = useState('ponto'), [versions, setVersions] = useState([]), [sessions, setSessions] = useState([]), [projects, setProjects] = useState([]);
  const [ready, setReady] = useState(false), [error, setError] = useState(false), [busy, setBusy] = useState(false), [now, setNow] = useState(Date.now());
  const lock = useRef(false), scroll = useRef(null);
  const refresh = async () => { try { const [v, p, a] = await Promise.all([listVersions(), listSessions(), listProjects()]); setVersions(v); setSessions(p); setProjects(a); setError(false); setReady(true); } catch { setError(true); setReady(false); } setNow(Date.now()); };
  useEffect(() => { refresh(); const timer = setInterval(() => setNow(Date.now()), 1000); const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(); }); return () => { clearInterval(timer); listener.remove(); }; }, []);
  const active = sessions.find(item => item.state !== 'finished'), version = versionForDate(versions, dateKey(now));
  const punch = async type => { if (lock.current || !ready) return; lock.current = true; setBusy(true); try { setSessions(await recordPunch(active?.id, type, version)); setNow(Date.now()); } catch (err) { Alert.alert('Não foi possível registrar', err.message); await refresh(); } finally { lock.current = false; setBusy(false); } };
  const finish = () => Alert.alert('Encerrar jornada?', 'O horário da saída será salvo ao confirmar.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Registrar saída', onPress: () => punch('finish') }]);
  const day = dailyTotals(sessions, now)[dateKey(now)];
  const dailySessions = sessions.filter(session => session.events.some(event => dateKey(event.at) === dateKey(now)) || session.id === active?.id);
  return <SafeAreaView style={[s.screen, { paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 }]}><StatusBar barStyle="light-content" backgroundColor="#102b29" /><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    {error ? <View style={s.content}><Text style={s.title}>Seus dados</Text><Text style={s.subtitle}>Não foi possível abrir o armazenamento.</Text><Button title="Tentar novamente" onPress={refresh} /></View> : !ready ? <View style={s.content}><Text style={s.subtitle}>Abrindo seus dados…</Text></View> : tab === 'trabalho' ? <WorkScreen onSaved={refresh} /> : <ScrollView ref={scroll} key={tab} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"><Text style={s.brand}>BATE-PONTO</Text>
    {tab === 'ponto' && <><Text style={s.title}>Seu tempo conta.</Text><Text style={s.subtitle}>{displayDate(dateKey(now))} · salvo neste aparelho</Text><Card><Text style={s.badge}>{active?.state === 'working' ? 'EM TRABALHO' : active?.state === 'paused' ? 'EM INTERVALO' : 'PRONTO PARA COMEÇAR'}</Text><Text style={s.clock}>{clock(active ? elapsed(active, now) : 0)}</Text><Text style={[s.body, { textAlign: 'center' }]}>Tempo trabalhado nesta jornada</Text>
    {!active ? <Button title="Registrar entrada" disabled={busy || !version} onPress={() => punch('start')} /> : <><Button title={active.state === 'working' ? 'Iniciar intervalo' : 'Retomar trabalho'} disabled={busy} onPress={() => punch(active.state === 'working' ? 'break' : 'resume')} /><Button title="Registrar saída" disabled={busy} secondary onPress={finish} /></>}
    {!version && !active && <><Text style={s.warning}>Salve Meu Trabalho com validade para hoje antes da primeira entrada.</Text><Button title="Configurar Meu Trabalho" secondary onPress={() => setTab('trabalho')} /></>}<Text style={s.note}>Intervalos ficam fora da contagem. Ao reabrir o app, o tempo é recuperado pelos horários salvos. Mantenha data e hora automáticas no celular.</Text></Card>
    <Card><Text style={s.heading}>Hoje, até agora</Text><Text style={s.metric}>{hours(day?.ms ?? 0)}</Text><Text style={s.body}>Total trabalhado no dia</Text>{day && <Text style={s.note}>{day.pending ? 'Excedentes pendentes: compensação não informada.' : `Excedente diário estimado: ${hours(day.extraMs)}`}</Text>}</Card>
    <Card><Text style={s.heading}>Registros de hoje</Text>{!dailySessions.length && <Text style={s.body}>Sua primeira entrada aparecerá aqui.</Text>}{dailySessions.map(session => <View key={session.id}><Text style={s.note}>Jornada de {displayDate(dateKey(session.startedAt))}</Text>{session.events.map((event, index) => <View key={index} style={[s.row, { marginVertical: 6 }]}><Text style={s.body}>{names[event.type]}</Text><Text style={s.label}>{new Date(event.at).toLocaleTimeString('pt-BR')}</Text></View>)}<View style={s.divider} /></View>)}</Card></>}
    {tab === 'horas' && <HoursScreen sessions={sessions} versions={versions} now={now} />}{tab === 'agenda' && <AgendaScreen projects={projects} setProjects={setProjects} now={now} onEdit={() => scroll.current?.scrollTo({ y: 0, animated: true })} />}{tab === 'ganhos' && <EarningsScreen now={now} />}
    </ScrollView>}</KeyboardAvoidingView><View accessibilityRole="tablist" style={s.nav}>{tabs.map(([id, label, icon]) => <TouchableOpacity accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: tab === id }} key={id} style={s.tab} onPress={() => setTab(id)}><Text style={[s.tabText, { fontSize: 22, marginBottom: 3 }, tab === id && s.selected]}>{icon}</Text><Text style={[s.tabText, tab === id && s.selected]}>{label}</Text></TouchableOpacity>)}</View></SafeAreaView>;
}
