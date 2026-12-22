/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  loadInitialData, 
  saveAllData,
  SEED_ATHLETES,
  SEED_EXERCISES,
  SEED_WORKOUTS,
  SEED_LOGS,
  SEED_CLOSED
} from './services/dbService';
import { Exercise, LogEntry } from './types';
import APPS_SCRIPT_CODE_TEMPLATE from '../apps-script/Code.gs?raw';
import {
  AppData,
  Change,
  DELETED_MARK,
  addPending,
  applyChange,
  createChange,
  diffLogs,
  getPending,
  logKey,
  markSent,
  removePending,
  withLocalChanges,
} from './services/syncQueue';
import { toLocalDateString } from './services/sessionStore';
import WorkoutTracker from './components/WorkoutTracker';
import ExerciseManager from './components/ExerciseManager';
import StatsViewer from './components/StatsViewer';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Dumbbell, 
  TrendingUp, 
  Users, 
  Calendar, 
  Activity, 
  Settings, 
  Copy, 
  Check, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  AlertTriangle, 
  ExternalLink 
} from 'lucide-react';
import {
  getActiveSpreadsheetId,
  getAppsScriptUrl,
  setActiveSpreadsheetId,
  setAppsScriptUrl,
  setupSpreadsheetAndSeed,
  loadDataFromSpreadsheet,
  getScriptVersion,
  getSessionPrice,
  sendChange,
} from './services/googleSheetsService';

export default function App() {
  const [data, setData] = useState<AppData | null>(null);

  const [activeTab, setActiveTab] = useState<'workout' | 'stats'>('workout');
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'success' | 'failed' | 'offline'>('connecting');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [tempSpreadsheetId, setTempSpreadsheetId] = useState(getActiveSpreadsheetId());
  const [tempAppsScriptUrl, setTempAppsScriptUrl] = useState(getAppsScriptUrl() || '');
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeInstructionStep, setActiveInstructionStep] = useState(0);

  // Initialize and load from Google Sheets
  const handleConnect = async () => {
    setConnectionStatus('connecting');
    setConnectionError(null);
    const sheetId = getActiveSpreadsheetId();
    
    try {
      // 1. Fetch from sheet
      const response = await loadDataFromSpreadsheet(sheetId);
      
      // 2. If data is empty (completely uninitialized sheet), seed it automatically
      if (response.exercises.length === 0 && response.workouts.length === 0 && response.logs.length === 0) {
        console.log('Google Sheet is empty. Automatically initializing structure and seeding default training templates...');
        const localData = loadInitialData();
        await setupSpreadsheetAndSeed(
          sheetId,
          SEED_EXERCISES,
          SEED_WORKOUTS,
          SEED_LOGS,
          SEED_CLOSED,
          localData.paidWorkouts || []
        );
        
        // Reload after seeding
        const seededResponse = await loadDataFromSpreadsheet(sheetId);
        const initialFullData = {
          athletes: SEED_ATHLETES,
          exercises: seededResponse.exercises.length > 0 ? seededResponse.exercises : SEED_EXERCISES,
          workouts: seededResponse.workouts.length > 0 ? seededResponse.workouts : SEED_WORKOUTS,
          logs: seededResponse.logs.length > 0 ? seededResponse.logs : SEED_LOGS,
          closed: seededResponse.closed.length > 0 ? seededResponse.closed : SEED_CLOSED,
          paidWorkouts: seededResponse.paidWorkouts,
        };
        setData(withLocalChanges(initialFullData));
      } else {
        // Successful load
        setData(withLocalChanges({ athletes: SEED_ATHLETES, ...response }));
      }
      setConnectionStatus('success');
      flushPending();
    } catch (err: any) {
      console.error('Initialization Google Sheets load error:', err);
      setConnectionError(err.message || 'Ошибка подключения к Google Sheets.');
      setConnectionStatus('failed');
    }
  };

  useEffect(() => {
    handleConnect();
  }, []);

  const handleContinueOffline = () => {
    const loaded = loadInitialData();
    setData(loaded);
    setConnectionStatus('offline');
  };

  // Keep a copy on the device for working without a connection
  useEffect(() => {
    if (data) saveAllData(data);
  }, [data]);

  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'failed'>('idle');
  const isFlushing = useRef(false);

  // Sends waiting changes one by one. A change leaves the device's queue only after the sheet accepts it.
  const flushPending = async () => {
    if (isFlushing.current || getPending().length === 0) return;
    isFlushing.current = true;
    setSyncStatus('syncing');
    try {
      for (let next = getPending()[0]; next; next = getPending()[0]) {
        await sendChange(next);
        markSent(next);
        removePending(next.id);
      }
      setSyncStatus('idle');
    } catch (err) {
      console.warn('Google Sheets sync failed:', err);
      setSyncStatus('failed');
    } finally {
      isFlushing.current = false;
    }
  };

  // Picks up what was entered on other phones, without interrupting the screen
  const refreshQuietly = async () => {
    try {
      const response = await loadDataFromSpreadsheet(getActiveSpreadsheetId());
      if (response.exercises.length === 0) return;
      setData(withLocalChanges({ athletes: SEED_ATHLETES, ...response }));
      setConnectionStatus('success');
    } catch (err) {
      console.warn('Quiet refresh failed:', err);
    }
  };

  const isLoaded = connectionStatus === 'success' || connectionStatus === 'offline';
  useEffect(() => {
    if (!isLoaded) return;
    const handleReturn = async () => {
      if (document.visibilityState !== 'visible') return;
      await flushPending();
      await refreshQuietly();
    };
    document.addEventListener('visibilitychange', handleReturn);
    window.addEventListener('online', handleReturn);
    return () => {
      document.removeEventListener('visibilitychange', handleReturn);
      window.removeEventListener('online', handleReturn);
    };
  }, [isLoaded]);

  const [scriptVersion, setScriptVersion] = useState<number | null>(null);
  useEffect(() => {
    if (!showSettingsModal) return;
    setScriptVersion(null);
    getScriptVersion().then(setScriptVersion, () => {});
  }, [showSettingsModal]);

  // Copy code utility
  const handleCopyScriptCode = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_CODE_TEMPLATE);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleSaveSettings = () => {
    setActiveSpreadsheetId(tempSpreadsheetId);
    setAppsScriptUrl(tempAppsScriptUrl);
    setShowSettingsModal(false);
    handleConnect();
  };

  if (connectionStatus === 'connecting') {
    return (
      <div className="min-h-screen bg-bg-dark flex flex-col items-center justify-center font-sans text-white p-6">
        <div className="flex flex-col items-center gap-6 max-w-md text-center">
          <div className="relative">
            <div className="absolute inset-0 bg-accent-lime/20 blur-xl rounded-full animate-pulse"></div>
            <div className="relative w-20 h-20 rounded-2xl bg-accent-lime flex items-center justify-center shadow-2xl shadow-accent-lime/30 animate-bounce">
              <Dumbbell className="h-10 w-10 text-black animate-spin" style={{ animationDuration: '3s' }} />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-black italic text-accent-lime tracking-tight">КАЧАЛКА</h1>
          </div>
          <div className="space-y-2 mt-4">
            <div className="flex items-center justify-center gap-2 text-sm font-semibold text-gray-200">
              <RefreshCw className="h-4 w-4 text-accent-lime animate-spin" />
              <span>Синхронизация с базой данных...</span>
            </div>
            <p className="text-xs text-gray-500 max-w-sm">
              Подключаемся к Google Таблице и загружаем актуальные результаты тренировок.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (connectionStatus === 'failed') {
    return (
      <div className="min-h-screen bg-bg-dark text-[#E0E0E0] font-sans flex flex-col p-4 sm:p-8 selection:bg-accent-lime selection:text-black">
        <div className="max-w-4xl mx-auto w-full space-y-6 my-auto py-8">
          {/* Logo */}
          <div className="flex items-center gap-2.5 justify-center sm:justify-start">
            <div className="w-10 h-10 rounded-xl bg-accent-lime flex items-center justify-center">
              <Dumbbell className="h-5 w-5 text-black" />
            </div>
            <div>
              <h1 className="font-black italic text-lg sm:text-xl tracking-tighter text-accent-lime leading-none">КАЧАЛКА</h1>
            </div>
          </div>

          {/* Main Error Box */}
          <div className="bg-card-dark border border-red-500/30 rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500"></div>
            
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400 shrink-0 mx-auto sm:mx-0">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-4 text-center sm:text-left flex-1">
                <div>
                  <h2 className="text-lg font-black tracking-tight text-white uppercase">Проблема подключения к Google Таблице</h2>
                  <p className="text-xs text-gray-400 mt-1">Обычно это происходит при первом запуске, если ваш Google Apps Script не развернут или не авторизован.</p>
                </div>

                <div className="bg-black/40 border border-border-dark p-3.5 rounded-xl font-mono text-xs text-red-400 whitespace-pre-wrap leading-relaxed text-left">
                  {connectionError}
                </div>

                {/* Primary Action Buttons */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <button
                    onClick={handleConnect}
                    className="flex items-center justify-center gap-2 bg-accent-lime text-black font-extrabold text-sm py-3 px-6 rounded-xl hover:bg-opacity-90 transition-all uppercase tracking-wider cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4 animate-spin" style={{ animationDuration: '3s' }} />
                    Попробовать снова
                  </button>
                  <button
                    onClick={handleContinueOffline}
                    className="flex items-center justify-center gap-2 bg-card-dark border border-border-dark text-gray-300 font-extrabold text-sm py-3 px-6 rounded-xl hover:text-white hover:bg-[#202020] transition-all uppercase tracking-wider cursor-pointer"
                  >
                    <WifiOff className="h-4 w-4" />
                    Работать офлайн (локально)
                  </button>
                  <button
                    onClick={() => {
                      setTempSpreadsheetId(getActiveSpreadsheetId());
                      setTempAppsScriptUrl(getAppsScriptUrl() || '');
                      setShowSettingsModal(true);
                    }}
                    className="flex items-center justify-center gap-2 bg-[#202020]/50 border border-border-dark text-gray-400 font-bold text-sm py-3 px-5 rounded-xl hover:text-white transition-all cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                    Изменить ссылки
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Collapsible/Tabbed Instructions */}
          <div className="bg-card-dark border border-border-dark rounded-2xl p-6 space-y-5 shadow-xl">
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent-lime"></span>
              Инструкция по настройке и исправлению скрипта
            </h3>

            {/* Steps Nav */}
            <div className="grid grid-cols-4 gap-1.5 border-b border-border-dark pb-3">
              {[
                '1. Сделать таблицу публичной',
                '2. Открыть редактор кода',
                '3. Вставить код',
                '4. Развернуть Веб-приложение'
              ].map((stepTitle, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveInstructionStep(idx)}
                  className={`py-2 px-1.5 text-[11px] font-bold uppercase tracking-wider text-center border-b-2 transition-all ${
                    activeInstructionStep === idx
                      ? 'border-accent-lime text-accent-lime font-black'
                      : 'border-transparent text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {stepTitle.split('. ')[0]}. {stepTitle.split('. ')[1].slice(0, 16)}...
                </button>
              ))}
            </div>

            {/* Active Step Content */}
            <div className="text-xs text-gray-300 space-y-4">
              {activeInstructionStep === 0 && (
                <div className="space-y-3 leading-relaxed">
                  <p>
                    Для быстрой и надежной работы приложение считывает архив тренировок напрямую. Для этого таблица должна быть доступна для чтения всем, у кого есть ссылка.
                  </p>
                  <ol className="list-decimal pl-5 space-y-2 text-gray-400">
                    <li>Откройте вашу таблицу: <a href="https://docs.google.com/spreadsheets/d/1XbAN6Chyb5cAEbehf5pNcGmg4Fd_UG1vBGgTG5Xmha8/edit" target="_blank" rel="noreferrer" className="text-accent-lime hover:underline font-bold inline-flex items-center gap-0.5">Открыть Таблицу <ExternalLink className="h-3 w-3" /></a></li>
                    <li>В правом верхнем углу нажмите кнопку <strong className="text-white">Настройки доступа (Share)</strong>.</li>
                    <li>В секции общего доступа измените <strong className="text-white">«Ограниченный доступ» (Restricted)</strong> на <strong className="text-white">«Все, у кого есть ссылка» (Anyone with the link)</strong>.</li>
                    <li>Убедитесь, что роль справа установлена как <strong className="text-white">«Читатель» (Viewer)</strong>.</li>
                    <li>Нажмите <strong className="text-white">Готово (Done)</strong>.</li>
                  </ol>
                </div>
              )}

              {activeInstructionStep === 1 && (
                <div className="space-y-3 leading-relaxed">
                  <p>
                    Вам нужно прикрепить специальный скрипт к вашей таблице, чтобы приложение могло записывать новые тренировки в реальном времени.
                  </p>
                  <ol className="list-decimal pl-5 space-y-2 text-gray-400">
                    <li>В вашей таблице перейдите в меню: <strong className="text-white">Расширения (Extensions) &rarr; Apps Script</strong>.</li>
                    <li>Откроется редактор кода Google Apps Script. В левой колонке вы увидите файл <code className="text-gray-300">Код.gs</code> (или Code.gs).</li>
                    <li>Выделите весь существующий код в окне редактора и <strong className="text-red-400">удалите его полностью</strong>.</li>
                  </ol>
                </div>
              )}

              {activeInstructionStep === 2 && (
                <div className="space-y-3">
                  <p className="leading-relaxed">
                    Скопируйте исправленный нами код, поддерживающий автономную работу, запуск в качестве независимого приложения, и автоматическое создание листов (Logs, Exercises, Workouts, Closed) при первом обращении.
                  </p>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center bg-[#151515] px-4 py-2 rounded-t-xl border-t border-x border-border-dark">
                      <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">Код для Код.gs</span>
                      <button
                        onClick={handleCopyScriptCode}
                        className="flex items-center gap-1 bg-accent-lime hover:bg-opacity-90 text-black text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md transition-colors"
                      >
                        {copiedScript ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedScript ? 'Скопировано!' : 'Копировать'}
                      </button>
                    </div>
                    <pre className="bg-black/60 border border-border-dark p-4 rounded-b-xl text-left text-[10px] font-mono text-emerald-400 overflow-x-auto max-h-60 leading-relaxed scrollbar-thin">
                      {APPS_SCRIPT_CODE_TEMPLATE}
                    </pre>
                  </div>
                </div>
              )}

              {activeInstructionStep === 3 && (
                <div className="space-y-3 leading-relaxed">
                  <p>
                    Правильное развертывание скрипта — это самый важный шаг. Следуйте строго этой инструкции:
                  </p>
                  <ol className="list-decimal pl-5 space-y-2 text-gray-400">
                    <li>В верхнем меню редактора нажмите на иконку <strong className="text-white">Сохранить проект</strong> (дискета).</li>
                    <li>Нажмите на синюю кнопку <strong className="text-white">Начать развертывание (Deploy) &rarr; Новое развертывание (New deployment)</strong>.</li>
                    <li>В левом верхнем углу открывшегося окна нажмите на шестеренку <strong className="text-white">«Выберите тип» (Select type)</strong> и выберите <strong className="text-white">«Веб-приложение» (Web app)</strong>.</li>
                    <li>Установите настройки в точности так:
                      <ul className="list-disc pl-5 mt-1 space-y-1 text-gray-300">
                        <li>Описание: <code className="text-accent-lime">Качалка БД v1</code></li>
                        <li>Запуск от имени (Execute as): <strong className="text-white">Я (ваша почта)</strong></li>
                        <li>У кого есть доступ (Who has access): <strong className="text-white">Все (Anyone)</strong> (это крайне важно для CORS!)</li>
                      </ul>
                    </li>
                    <li>Нажмите синюю кнопку <strong className="text-white">Развернуть (Deploy)</strong>.</li>
                    <li>Появится запрос авторизации. Нажмите <strong className="text-white">Предоставить доступ (Authorize Access)</strong>, выберите вашу учетную запись Google.</li>
                    <li>Появится предупреждение безопасности. Нажмите снизу слева <strong className="text-gray-400 underline">«Дополнительные настройки» (Advanced)</strong>, а затем внизу ссылку <strong className="text-red-400">«Перейти к проекту Untitled (небезопасно)»</strong>.</li>
                    <li>Нажмите кнопку <strong className="text-white">Разрешить (Allow)</strong>.</li>
                    <li>Скопируйте полученный <strong className="text-accent-lime">URL веб-приложения (Web App URL)</strong> и вставьте его в настройки нашего приложения, нажав на кнопку «Изменить ссылки» выше.</li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const commit = (change: Change) => {
    addPending(change);
    setData(prev => prev && applyChange(prev, change));
    flushPending();
  };

  const toPaySession = (date: string, athleteId: string, paid?: boolean) => ({
    sessionKey: `${date}_${athleteId}`,
    date,
    athleteId,
    amount: getSessionPrice(athleteId),
    ...(paid === undefined ? {} : { paid }),
  });

  // Rows this app can show; anything else on the same date in the sheet is left alone
  const getShownLogs = (date: string) =>
    (data?.logs ?? []).filter(
      log =>
        log.date === date &&
        data?.exercises.some(ex => ex.id === log.exerciseId) &&
        data?.athletes.some(a => a.id === log.athleteId)
    );

  // Only this workout's own athletes are passed in; others may have a separate workout on the same date
  const handleSaveWorkout = (date: string, newLogs: LogEntry[], addExercises: Exercise[], knownLogKeys: string[]) => {
    const logChanges = diffLogs(getShownLogs(date), newLogs, knownLogKeys);
    const athleteIds = [...new Set(logChanges.saveLogs.map(log => log.athleteId))];
    commit(createChange({ ...logChanges, addExercises, sessions: athleteIds.map(id => toPaySession(date, id)) }));
  };

  const handleDeleteWorkout = (date: string, athleteIds: string[]) => {
    const shown = getShownLogs(date).filter(log => athleteIds.includes(log.athleteId));
    commit(createChange(diffLogs(shown, [], shown.map(logKey))));
  };

  const handleAddExercise = (exercise: Exercise) => {
    commit(createChange({ addExercises: [exercise] }));
  };

  const deletedExerciseIds = (data?.closed ?? []).filter(c => c.athleteId === DELETED_MARK).map(c => c.exerciseId);

  const handleSetExerciseDeleted = (exerciseId: string, deleted: boolean) => {
    const closedAt = deleted ? toLocalDateString(new Date()) : null;
    commit(createChange({ closed: [{ athleteId: DELETED_MARK, exerciseId, closedAt }] }));
  };

  // Toggle closed status for an athlete's exercise
  const handleToggleCloseExercise = (athleteId: string, exerciseId: string) => {
    const isClosed = data?.closed.some(c => c.athleteId === athleteId && c.exerciseId === exerciseId);
    commit(createChange({ closed: [{ athleteId, exerciseId, closedAt: isClosed ? null : toLocalDateString(new Date()) }] }));
  };

  const handleUpdatePaidWorkouts = (updated: string[]) => {
    const current = data?.paidWorkouts ?? [];
    const toSession = (key: string, paid: boolean) => {
      const [date, athleteId = 'all'] = key.split('_');
      return { ...toPaySession(date, athleteId, paid), sessionKey: key };
    };
    commit(createChange({
      sessions: [
        ...updated.filter(key => !current.includes(key)).map(key => toSession(key, true)),
        ...current.filter(key => !updated.includes(key)).map(key => toSession(key, false)),
      ],
    }));
  };

  const totalSetsLogged = data?.logs.reduce((sum, log) => sum + log.sets, 0) || 0;
  const uniqueWorkoutDays = new Set(data?.logs.map(log => log.date) || []).size;

  return (
    <div className="min-h-screen bg-bg-dark text-[#E0E0E0] font-sans flex flex-col selection:bg-accent-lime selection:text-black">
      {/* Top Navigation Coach Bar */}
      <header className="bg-black border-b border-border-dark sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center gap-2 h-16">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-accent-lime flex items-center justify-center shadow-lg shadow-accent-lime/15">
                <Dumbbell className="h-5 w-5 text-black" />
              </div>
              <div className="hidden sm:block">
                <h1 className="font-black italic text-lg sm:text-xl tracking-tighter text-accent-lime leading-none">КАЧАЛКА</h1>
              </div>
            </div>

            <nav className="flex bg-card-dark border border-border-dark rounded-xl p-1" aria-label="Разделы">
              {([
                ['workout', 'Тренировка', Dumbbell],
                ['stats', 'Статистика', TrendingUp],
              ] as const).map(([tab, label, Icon]) => (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveTab(tab);
                    window.scrollTo(0, 0);
                  }}
                  aria-current={activeTab === tab ? 'page' : undefined}
                  className={`h-10 flex items-center gap-1.5 px-2.5 sm:px-4 text-[13px] font-bold rounded-lg cursor-pointer transition-colors ${
                    activeTab === tab ? 'bg-accent-lime text-black' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Icon className="hidden sm:block h-4 w-4" />
                  {label}
                </button>
              ))}
            </nav>

            {/* Micro Metrics Dashboard Banner */}
            <div className="hidden lg:flex items-center gap-6 text-xs text-gray-400 border-l border-border-dark pl-6">
              <div className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-accent-lime/80" />
                <span>Спортсмены: <strong className="text-white font-bold font-mono">{data?.athletes.map(a => a.name).join(', ')}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#818cf8]" />
                <span>Дней занятий: <strong className="text-white font-bold font-mono">{uniqueWorkoutDays}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-amber-400" />
                <span>Всего подходов: <strong className="text-white font-bold font-mono">{totalSetsLogged}</strong></span>
              </div>
            </div>

            {/* Connection Status & Settings Control */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setTempSpreadsheetId(getActiveSpreadsheetId());
                  setTempAppsScriptUrl(getAppsScriptUrl() || '');
                  setShowSettingsModal(true);
                }}
                className="w-11 h-11 flex items-center justify-center rounded-lg bg-card-dark hover:bg-[#202020] border border-border-dark transition-colors group cursor-pointer"
                title="Настройки подключения"
              >
                <Settings className="h-4 w-4 text-gray-400 group-hover:text-accent-lime transition-colors" />
              </button>
              
              <button
                onClick={handleConnect}
                className={`inline-flex items-center gap-1.5 bg-card-dark text-[11px] font-bold uppercase tracking-wider min-w-11 h-11 justify-center px-3 rounded-lg border border-border-dark transition-all cursor-pointer ${
                  connectionStatus === 'success' 
                    ? 'text-[#C1FF72] hover:text-white' 
                    : connectionStatus === 'offline'
                    ? 'text-amber-400 hover:text-white'
                    : 'text-red-400 hover:text-white'
                }`}
                title={connectionStatus === 'success' ? 'Синхронизировано. Нажмите, чтобы обновить данные.' : 'Режим офлайн. Нажмите для подключения.'}
              >
                {connectionStatus === 'success' ? (
                  <>
                    <Wifi className={`h-3.5 w-3.5 text-accent-lime ${syncStatus === 'syncing' ? 'animate-pulse' : ''}`} />
                    <span className="hidden sm:inline">{syncStatus === 'syncing' ? 'Запись…' : 'Sheets БД'}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Офлайн</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Body with Transitions */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] w-full">
        {syncStatus === 'failed' && data && (
          <div role="alert" className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3 bg-red-950/40 border border-red-500/40 rounded-xl p-4 text-sm text-red-200">
            <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
            <p className="flex-1">
              Не получилось записать в Google Таблицу. Данные сохранены на этом устройстве и отправятся, когда появится связь.
            </p>
            <button
              onClick={flushPending}
              className="shrink-0 bg-red-500 hover:bg-red-400 text-white font-bold rounded-lg px-4 py-2.5 cursor-pointer"
            >
              Отправить сейчас
            </button>
          </div>
        )}
        <AnimatePresence mode="wait">
          {data && (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'workout' && (
                <WorkoutTracker
                  athletes={data.athletes}
                  exercises={data.exercises}
                  logs={data.logs}
                  closed={data.closed}
                  onSaveWorkout={handleSaveWorkout}
                  onDeleteWorkout={handleDeleteWorkout}
                  onToggleCloseExercise={handleToggleCloseExercise}
                  onAddExercise={handleAddExercise}
                  deletedExerciseIds={deletedExerciseIds}
                  onRestoreExercise={id => handleSetExerciseDeleted(id, false)}
                />
              )}

              {activeTab === 'stats' && (
                <StatsViewer
                  athletes={data.athletes}
                  exercises={data.exercises.filter(ex => !deletedExerciseIds.includes(ex.id))}
                  logs={data.logs}
                  paidWorkouts={data.paidWorkouts || []}
                  onUpdatePaidWorkouts={handleUpdatePaidWorkouts}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] bg-black/80 backdrop-blur-sm">
          <div className="bg-card-dark border border-border-dark rounded-2xl max-w-lg w-full max-h-full overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-border-dark">
              <h3 className="text-lg font-black text-white uppercase tracking-tight flex items-center gap-2">
                <Settings className="h-5 w-5 text-accent-lime" />
                Настройки
              </h3>
              <button 
                onClick={() => setShowSettingsModal(false)}
                aria-label="Закрыть настройки"
                className="w-11 h-11 -mr-2 text-gray-400 hover:text-white text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {data && (
              <ExerciseManager
                exercises={data.exercises}
                logs={data.logs}
                deletedIds={deletedExerciseIds}
                onSetDeleted={handleSetExerciseDeleted}
              />
            )}

            <h4 className="text-base font-black text-white pt-2 border-t border-border-dark">Google Таблица</h4>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">ID Google Таблицы</label>
                <input
                  type="text"
                  value={tempSpreadsheetId}
                  onChange={(e) => setTempSpreadsheetId(e.target.value)}
                  placeholder="Например: 1XbAN6Chyb5cAEbehf5pNcGmg4Fd_UG1vBGgTG5Xmha8"
                  className="w-full bg-black border border-border-dark rounded-xl px-3.5 py-2.5 font-mono text-xs text-white focus:outline-none focus:border-accent-lime"
                />
                <span className="text-[10px] text-gray-500 leading-normal block">
                  Буквенно-цифровой код из адресной строки вашей таблицы.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">URL Google Apps Script Web App</label>
                <input
                  type="text"
                  value={tempAppsScriptUrl}
                  onChange={(e) => setTempAppsScriptUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full bg-black border border-border-dark rounded-xl px-3.5 py-2.5 font-mono text-xs text-white focus:outline-none focus:border-accent-lime"
                />
                <span className="text-[10px] text-gray-500 leading-normal block">
                  Веб-ссылка, сгенерированная при развертывании в Apps Script.
                </span>
              </div>
            </div>

            <div className="bg-black/40 border border-border-dark rounded-xl p-3.5 space-y-3">
              <p className="text-sm text-gray-300">
                {scriptVersion === null
                  ? 'Проверяем скрипт таблицы…'
                  : scriptVersion >= 3
                    ? '✓ Скрипт таблицы обновлён: записи с разных телефонов не затирают друг друга.'
                    : 'Скрипт таблицы старый. Замените его код на новый и разверните новую версию.'}
              </p>
              <button
                onClick={handleCopyScriptCode}
                className="w-full h-11 inline-flex items-center justify-center gap-2 bg-input-dark border border-border-dark text-gray-200 font-bold text-sm rounded-lg cursor-pointer"
              >
                {copiedScript ? <Check className="h-4 w-4 text-accent-lime" /> : <Copy className="h-4 w-4" />}
                {copiedScript ? 'Скопировано' : 'Скопировать новый код'}
              </button>
            </div>

            <div className="flex gap-2 pt-3">
              <button
                onClick={handleSaveSettings}
                className="flex-1 bg-accent-lime hover:bg-opacity-90 text-black font-extrabold text-sm py-2.5 rounded-xl transition-all uppercase tracking-wider cursor-pointer"
              >
                Сохранить и подключиться
              </button>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="bg-[#202020] text-gray-300 hover:text-white font-bold text-sm px-4 py-2.5 rounded-xl transition-all cursor-pointer"
              >
                Отмена
              </button>
            </div>

            <a href="https://repdb.co" target="_blank" rel="noreferrer" className="block text-center text-xs text-gray-500 hover:text-gray-300 underline">
              Exercise data by RepDB (repdb.co)
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
