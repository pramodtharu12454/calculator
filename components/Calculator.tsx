'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { all, create, MathJsInstance } from 'mathjs';
import { ArrowDownToLine, Clock3, Delete, Download, History, Moon, Settings, Sun, X, CloudSun, MapPin } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type AngleMode = 'DEG' | 'RAD';
type CalculatorMode = 'STANDARD' | 'SCIENTIFIC';
type Language = 'en' | 'ne';
type WeatherInfo = { temperature: number; code: number; wind: number };
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> };
type HistoryItem = { expression: string; result: string; id: number };
type Key = { label: string; value?: string; kind?: 'number' | 'operator' | 'function' | 'utility' | 'equals'; action?: string; small?: string };

const math: MathJsInstance = create(all, { number: 'BigNumber', precision: 64 });
const rows: Key[][] = [
  [
    { label: 'sin', value: 'sin(', kind: 'function' }, { label: 'cos', value: 'cos(', kind: 'function' },
    { label: 'tan', value: 'tan(', kind: 'function' }, { label: 'DEG', action: 'angle', kind: 'utility' },
    { label: '2nd', action: 'inverse', kind: 'utility' },
  ],
  [
    { label: 'ln', value: 'ln(', kind: 'function' }, { label: 'log', value: 'log(', kind: 'function' },
    { label: '(', value: '(', kind: 'function' }, { label: ')', value: ')', kind: 'function' },
    { label: '÷', value: '÷', kind: 'operator' },
  ],
  [
    { label: '√', value: 'sqrt(', kind: 'function' }, { label: 'x²', value: '^2', kind: 'function' },
    { label: 'xʸ', value: '^', kind: 'function' }, { label: 'n!', value: '!', kind: 'function' },
    { label: '×', value: '×', kind: 'operator' },
  ],
  [
    { label: '7', value: '7', kind: 'number' }, { label: '8', value: '8', kind: 'number' },
    { label: '9', value: '9', kind: 'number' }, { label: 'AC', action: 'clear', kind: 'utility' },
    { label: '−', value: '−', kind: 'operator' },
  ],
  [
    { label: '4', value: '4', kind: 'number' }, { label: '5', value: '5', kind: 'number' },
    { label: '6', value: '6', kind: 'number' }, { label: 'C', action: 'clearEntry', kind: 'utility' },
    { label: '+', value: '+', kind: 'operator' },
  ],
  [
    { label: '1', value: '1', kind: 'number' }, { label: '2', value: '2', kind: 'number' },
    { label: '3', value: '3', kind: 'number' }, { label: '⌫', action: 'backspace', kind: 'utility' },
    { label: '%', value: '%', kind: 'operator' },
  ],
  [
    { label: 'π', value: 'pi', kind: 'function' }, { label: 'e', value: 'e', kind: 'function' },
    { label: 'Ans', action: 'ans', kind: 'function' }, { label: '0', value: '0', kind: 'number' },
    { label: '.', value: '.', kind: 'number' },
  ],
  [
    { label: 'eˣ', value: 'exp(', kind: 'function' }, { label: '10ˣ', value: '10^', kind: 'function' },
    { label: '±', action: 'sign', kind: 'utility' }, { label: '=', action: 'equals', kind: 'equals' },
  ],
];
const standardRows: Key[][] = [
  [
    { label: 'AC', action: 'clear', kind: 'utility' }, { label: 'C', action: 'clearEntry', kind: 'utility' },
    { label: '⌫', action: 'backspace', kind: 'utility' }, { label: '÷', value: '÷', kind: 'operator' },
  ],
  [
    { label: '7', value: '7', kind: 'number' }, { label: '8', value: '8', kind: 'number' },
    { label: '9', value: '9', kind: 'number' }, { label: '×', value: '×', kind: 'operator' },
  ],
  [
    { label: '4', value: '4', kind: 'number' }, { label: '5', value: '5', kind: 'number' },
    { label: '6', value: '6', kind: 'number' }, { label: '−', value: '−', kind: 'operator' },
  ],
  [
    { label: '1', value: '1', kind: 'number' }, { label: '2', value: '2', kind: 'number' },
    { label: '3', value: '3', kind: 'number' }, { label: '+', value: '+', kind: 'operator' },
  ],
  [
    { label: '%', value: '%', kind: 'operator' }, { label: '0', value: '0', kind: 'number' },
    { label: '.', value: '.', kind: 'number' }, { label: '=', action: 'equals', kind: 'equals' },
  ],
  [
    { label: '(', value: '(', kind: 'function' }, { label: ')', value: ')', kind: 'function' },
    { label: 'Ans', action: 'ans', kind: 'function' }, { label: '±', action: 'sign', kind: 'utility' },
  ],
];

const formatValue = (value: unknown): string => {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Undefined');
    if (Object.is(value, -0)) return '0';
    return Number(value.toPrecision(12)).toString();
  }
  if (value && typeof value === 'object' && 'toNumber' in value) {
    const n = (value as { toNumber: () => number }).toNumber();
    if (!Number.isFinite(n)) throw new Error('Undefined');
    return Number(n.toPrecision(12)).toString();
  }
  if (typeof value === 'bigint') return value.toString();
  return String(value);
};

export default function Calculator() {
  const [expression, setExpression] = useState('');
  const [display, setDisplay] = useState('0');
  const [answer, setAnswer] = useState('0');
  const [angle, setAngle] = useState<AngleMode>('DEG');
  const [mode, setMode] = useState<CalculatorMode>('SCIENTIFIC');
  const [inverse, setInverse] = useState(false);
  const [memory, setMemory] = useState('0');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [fontFamily, setFontFamily] = useState<'sans' | 'mono'>('sans');
  const [now, setNow] = useState<Date | null>(null);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [weatherState, setWeatherState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installHelp, setInstallHelp] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const displayRef = useRef<HTMLDivElement>(null);
  const labels = language === 'ne'
    ? { calculator: 'वैज्ञानिक क्याल्कुलेटर', history: 'इतिहास', standard: 'सामान्य', scientific: 'वैज्ञानिक', settings: 'सेटिङहरू', appearance: 'रूपरङ', language: 'भाषा', fontSize: 'फन्ट आकार', dateTime: 'मिति र समय', weather: 'मौसम', enableWeather: 'मौसम देखाउनुहोस्', loading: 'लोड हुँदैछ…', noWeather: 'मौसम उपलब्ध छैन', design: 'प्रमोदद्वारा डिजाइन' }
    : { calculator: 'Scientific calculator', history: 'History', standard: 'STANDARD', scientific: 'SCIENTIFIC', settings: 'Settings', appearance: 'Appearance', language: 'Language', fontSize: 'Font size', dateTime: 'Date & time', weather: 'Weather', enableWeather: 'Show local weather', loading: 'Loading…', noWeather: 'Weather unavailable', design: 'DESIGNED BY PRAMOD' };

  useEffect(() => {
    setNow(new Date());
    if (window.matchMedia('(max-width: 640px)').matches) setMode('STANDARD');
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const loadWeather = useCallback(() => {
    if (!navigator.geolocation) { setWeatherState('error'); return; }
    setWeatherState('loading');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const params = new URLSearchParams({ latitude: String(coords.latitude), longitude: String(coords.longitude), current: 'temperature_2m,weather_code,wind_speed_10m', timezone: 'auto' });
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
        if (!response.ok) throw new Error('Weather unavailable');
        const data = await response.json() as { current?: { temperature_2m: number; weather_code: number; wind_speed_10m: number } };
        if (!data.current) throw new Error('Weather unavailable');
        setWeather({ temperature: data.current.temperature_2m, code: data.current.weather_code, wind: data.current.wind_speed_10m });
        setWeatherState('ready');
      } catch { setWeatherState('error'); }
    }, () => setWeatherState('error'), { timeout: 10000, maximumAge: 600000 });
  }, []);

  const weatherDescription = (code: number) => {
    if (code === 0) return language === 'ne' ? 'सफा' : 'Clear';
    if (code <= 3) return language === 'ne' ? 'बादल' : 'Cloudy';
    if (code <= 48) return language === 'ne' ? 'कुहिरो' : 'Fog';
    if (code <= 67 || (code >= 80 && code <= 82)) return language === 'ne' ? 'वर्षा' : 'Rain';
    if (code <= 77 || code === 85 || code === 86) return language === 'ne' ? 'हिउँ' : 'Snow';
    return language === 'ne' ? 'मेघगर्जन' : 'Thunderstorm';
  };

  const shownRows = useMemo(() => rows.map(row => row.map(key => {
    if (key.action === 'angle') return { ...key, label: angle };
    if (inverse && key.label === 'sin') return { ...key, label: 'sin⁻¹', value: 'asin(' };
    if (inverse && key.label === 'cos') return { ...key, label: 'cos⁻¹', value: 'acos(' };
    if (inverse && key.label === 'tan') return { ...key, label: 'tan⁻¹', value: 'atan(' };
    if (inverse && key.label === 'ln') return { ...key, label: 'eˣ', value: 'exp(' };
    if (inverse && key.label === 'log') return { ...key, label: '10ˣ', value: '10^' };
    return key;
  })), [angle, inverse]);

  const evaluate = useCallback((source: string): string => {
    const toRadians = (x: number) => angle === 'DEG' ? x * Math.PI / 180 : x;
    const fromRadians = (x: number) => angle === 'DEG' ? x * 180 / Math.PI : x;
    const scope = {
      sin: (x: number) => Math.sin(toRadians(x)), cos: (x: number) => Math.cos(toRadians(x)),
      tan: (x: number) => Math.tan(toRadians(x)), asin: (x: number) => fromRadians(Math.asin(x)),
      acos: (x: number) => fromRadians(Math.acos(x)), atan: (x: number) => fromRadians(Math.atan(x)),
      Ans: math.bignumber(answer), Mem: math.bignumber(memory),
    };
    try {
      const normalized = source.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-');
      return formatValue(math.evaluate(normalized, scope));
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '';
      if (/Undefined|Infinity|NaN|division by zero/i.test(message)) throw new Error('Undefined');
      throw new Error('Syntax Error');
    }
  }, [angle, answer, memory]);

  const insert = useCallback((value: string) => {
    setError('');
    setExpression(current => {
      const next = current + value;
      setDisplay(next || '0');
      return next;
    });
  }, []);

  const calculate = useCallback(() => {
    if (!expression.trim()) return;
    try {
      const result = evaluate(expression);
      setHistory(items => [{ expression, result, id: Date.now() }, ...items].slice(0, 30));
      setAnswer(result);
      setExpression(result);
      setDisplay(result);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Syntax Error');
    }
  }, [evaluate, expression]);

  const clear = useCallback(() => { setExpression(''); setDisplay('0'); setError(''); }, []);
  const backspace = useCallback(() => {
    setError('');
    setExpression(current => { const next = current.slice(0, -1); setDisplay(next || '0'); return next; });
  }, []);

  const perform = useCallback((key: Key) => {
    if (key.action === 'angle') { setAngle(value => value === 'DEG' ? 'RAD' : 'DEG'); return; }
    if (key.action === 'inverse') { setInverse(value => !value); return; }
    if (key.action === 'clear') { clear(); setAnswer('0'); return; }
    if (key.action === 'clearEntry') {
      setError('');
      setExpression(current => {
        const next = current.replace(/(?:\d+(?:\.\d*)?|\.\d+|pi|e|Ans)$/, '');
        setDisplay(next || '0'); return next;
      });
      return;
    }
    if (key.action === 'backspace') { backspace(); return; }
    if (key.action === 'equals') { calculate(); return; }
    if (key.action === 'ans') { insert('Ans'); return; }
    if (key.action === 'memoryRecall') { insert('Mem'); return; }
    if (key.action === 'memoryClear') { setMemory('0'); return; }
    if (key.action === 'memoryAdd' || key.action === 'memorySubtract') {
      try {
        const current = expression.trim() ? evaluate(expression) : display;
        const next = math.evaluate(`${memory}${key.action === 'memoryAdd' ? '+' : '-'}(${current})`).toString();
        setMemory(formatValue(next)); setError('');
      } catch { setError('Memory Error'); }
      return;
    }
    if (key.action === 'sign') { insert('(-'); return; }
    if (key.value) insert(key.value);
  }, [backspace, calculate, clear, insert]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key;
      if (/^[0-9.]$/.test(key)) { event.preventDefault(); insert(key); }
      else if (key === '+') { event.preventDefault(); insert('+'); }
      else if (key === '-') { event.preventDefault(); insert('−'); }
      else if (key === '*') { event.preventDefault(); insert('×'); }
      else if (key === '/') { event.preventDefault(); insert('÷'); }
      else if (key === '%') { event.preventDefault(); insert('%'); }
      else if (key === '(' || key === ')') { event.preventDefault(); insert(key); }
      else if (key === 'Enter' || key === '=') { event.preventDefault(); calculate(); }
      else if (key === 'Backspace') { event.preventDefault(); backspace(); }
      else if (key === 'Escape') { event.preventDefault(); clear(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [backspace, calculate, clear, insert]);

  useEffect(() => {
    if (displayRef.current) displayRef.current.scrollLeft = displayRef.current.scrollWidth;
  }, [display]);

  const loadHistory = (item: HistoryItem, useResult: boolean) => {
    const value = useResult ? item.result : item.expression;
    setExpression(value); setDisplay(value); setError(''); setHistoryOpen(false);
  };

  return (
    <div className={`calculator-shell relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 ${theme === 'light' ? 'light-mode' : ''}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-[-12rem] h-[32rem] w-[32rem] rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute -right-40 bottom-[-15rem] h-[36rem] w-[36rem] rounded-full bg-cyan-500/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[.035]" style={{ backgroundImage: 'radial-gradient(#fff 0.6px, transparent 0.6px)', backgroundSize: '18px 18px' }} />
      </div>

      <div className="calculator-content relative z-10 w-full max-w-[570px]">
        <header className="app-header mb-5 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-lg font-semibold text-violet-200 shadow-[0_0_25px_rgba(139,92,246,.15)]">∑</div>
            <div><p className="text-sm font-semibold tracking-[.18em] text-current">PRAMOD</p><p className="mt-0.5 text-[10px] uppercase tracking-[.2em] text-slate-500">{labels.calculator}</p></div>
          </div>
          <div className="flex items-center gap-2">
            <motion.button whileTap={{ scale: .92 }} whileHover={{ scale: 1.03 }} onClick={() => setTheme(value => value === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'day' : 'night'} mode`} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/[.08]">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </motion.button>
            {!installed && <motion.button whileTap={{ scale: .92 }} whileHover={{ scale: 1.03 }} onClick={async () => {
              if (installPrompt) {
                await installPrompt.prompt();
                const choice = await installPrompt.userChoice;
                if (choice.outcome === 'accepted') setInstallPrompt(null);
              } else setInstallHelp(true);
            }} aria-label="Install calculator app" title="Install app" className="grid h-10 w-10 place-items-center rounded-xl border border-violet-300/15 bg-violet-400/[.08] text-violet-200 hover:bg-violet-400/[.16]"><Download size={16} /></motion.button>}
            <motion.button whileTap={{ scale: .92 }} whileHover={{ scale: 1.03 }} onClick={() => setSettingsOpen(true)} aria-label={labels.settings} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/[.08]"><Settings size={16} /></motion.button>
            <motion.button whileTap={{ scale: .92 }} whileHover={{ scale: 1.03 }} onClick={() => setHistoryOpen(true)} aria-label={labels.history} className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 text-xs text-slate-300 transition-colors hover:bg-white/[.08]">
              <History size={15} /> <span className="history-label">{labels.history}</span>
            </motion.button>
          </div>
        </header>

        <div className="date-weather-bar mb-4 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
          <div className="flex items-center gap-2"><span className="font-medium text-current">{now?.toLocaleTimeString(language === 'ne' ? 'ne-NP' : 'en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) ?? '--:--:--'}</span><span className="text-slate-600">·</span><span>{now?.toLocaleDateString(language === 'ne' ? 'ne-NP' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) ?? '—'}</span></div>
          <div className="weather-chip flex items-center gap-1.5 rounded-lg border border-white/[.07] bg-white/[.035] px-2.5 py-1.5"><CloudSun size={14} className="text-cyan-300" />{weatherState === 'ready' && weather ? <span><strong>{Math.round(weather.temperature)}°C</strong> · {weatherDescription(weather.code)}<span className="weather-wind"> · {Math.round(weather.wind)} km/h</span><a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="weather-source ml-1 text-[9px] text-slate-500 underline">Open-Meteo</a></span> : weatherState === 'loading' ? <span>{labels.loading}</span> : <button onClick={loadWeather} className="hover:text-white">{weatherState === 'error' ? labels.noWeather : labels.enableWeather}</button>}</div>
        </div>

        <section className="calculator-card overflow-hidden rounded-[28px] border border-white/[.09] bg-[#11141e]/85 p-4 shadow-[0_30px_100px_rgba(0,0,0,.55)] backdrop-blur-2xl sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-white/[.07] bg-black/20 p-1" aria-label="Calculator mode">
              {(['STANDARD', 'SCIENTIFIC'] as CalculatorMode[]).map(item => <button key={item} onClick={() => setMode(item)} className={`relative rounded-lg px-3 py-2 text-[10px] font-semibold tracking-[.12em] transition-colors ${mode === item ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}>
                {mode === item && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-lg border border-white/[.08] bg-white/[.08]" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
                <span className="relative">{item === 'STANDARD' ? labels.standard : labels.scientific}</span>
              </button>)}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="memory-readout mr-1 text-[9px] font-semibold tracking-widest text-slate-600">MEM {memory}</span>
              {([{ label: 'MC', action: 'memoryClear' }, { label: 'MR', action: 'memoryRecall' }, { label: 'M−', action: 'memorySubtract' }, { label: 'M+', action: 'memoryAdd' }] as Key[]).map(key => <button key={key.action} onClick={() => perform(key)} className="rounded-md border border-white/[.06] bg-white/[.035] px-2 py-1.5 text-[9px] font-semibold text-slate-400 hover:bg-white/[.09] hover:text-white">{key.label}</button>)}
            </div>
          </div>
          <div className="calculator-display mb-4 rounded-[20px] border border-white/[.06] bg-[#090b12]/75 px-5 pb-4 pt-3 shadow-inner">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-md bg-violet-400/10 px-2 py-1 text-[10px] font-semibold tracking-[.12em] text-violet-300">{mode === 'SCIENTIFIC' ? angle : 'STANDARD'}</span>
              <span className="text-[10px] tracking-wide text-slate-600">ANS&nbsp; {answer}</span>
            </div>
            <div ref={displayRef} className={`h-12 overflow-x-auto whitespace-nowrap text-right font-light tracking-wide text-slate-400 [scrollbar-width:none] ${fontFamily === 'mono' ? 'font-mono' : 'font-sans'} ${fontSize === 'small' ? 'text-[18px]' : fontSize === 'large' ? 'text-[25px]' : 'text-[22px]'}`}>{expression || '0'}</div>
            <div className="mt-1 flex h-[52px] items-center justify-end overflow-hidden text-right">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={error || display} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: .16 }} className={`max-w-full truncate font-medium tracking-tight ${fontFamily === 'mono' ? 'font-mono' : 'font-sans'} ${fontSize === 'small' ? 'text-[30px]' : fontSize === 'large' ? 'text-[44px]' : 'text-[38px]'} ${error ? 'text-rose-400' : 'text-white'}`}>
                  {error || display}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className={`keypad-grid keypad-grid-${mode.toLowerCase()} grid gap-2 sm:gap-2.5 ${mode === 'SCIENTIFIC' ? 'grid-cols-5' : 'grid-cols-4'}`}>
            {(mode === 'SCIENTIFIC' ? shownRows : standardRows).flat().map((key, index) => {
              const isAngle = key.action === 'angle';
              const isUtility = key.kind === 'utility';
              const isOperator = key.kind === 'operator';
              const isFunction = key.kind === 'function';
              const classes = key.kind === 'equals'
                ? `${mode === 'SCIENTIFIC' ? 'col-span-2' : ''} bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-[0_8px_28px_rgba(99,102,241,.27)] hover:brightness-110`
                : isOperator ? 'bg-violet-500/[.13] text-violet-200 hover:bg-violet-500/25'
                : isUtility ? 'bg-white/[.055] text-slate-300 hover:bg-white/10'
                : isFunction ? 'bg-cyan-400/[.075] text-cyan-200 hover:bg-cyan-400/[.14]'
                : 'bg-white/[.045] text-slate-100 hover:bg-white/[.09]';
              return (
                <motion.button key={`${key.label}-${index}`} type="button" whileTap={{ scale: .92 }} whileHover={{ scale: 1.03 }} onClick={() => perform(key)} className={`relative flex h-[52px] items-center justify-center rounded-[15px] border border-white/[.055] text-[15px] font-medium transition-colors sm:h-[56px] ${classes} ${key.kind === 'equals' ? 'text-lg' : ''}`}>
                  {isAngle ? <span className="relative z-10 rounded-md px-2 py-1 text-[11px] font-bold tracking-widest text-violet-100">{key.label}</span> : key.action === 'backspace' ? <Delete size={17} /> : key.label}
                  {isAngle && <motion.span layoutId="angle-pill" className="absolute inset-[5px] rounded-[11px] border border-violet-300/20 bg-violet-400/15" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
                </motion.button>
              );
            })}
          </div>
          <div className="keyboard-help mt-4 flex items-center justify-between px-1 text-[10px] tracking-wide text-slate-600">
            <span>KEYBOARD READY</span><span>ENTER = &nbsp;·&nbsp; ESC = CLEAR</span>
          </div>
        </section>
        <p className="signature mt-4 text-center text-[10px] tracking-[.14em] text-slate-600">{labels.design}</p>
      </div>

      <AnimatePresence>
        {installHelp && <>
          <motion.button aria-label="Close install instructions" className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setInstallHelp(false)} />
          <motion.section role="dialog" aria-modal="true" aria-labelledby="install-title" initial={{ opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .98 }} className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-[#151824] p-5 text-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h2 id="install-title" className="font-semibold">Install Pramod Calculator</h2><button onClick={() => setInstallHelp(false)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg bg-white/[.07]"><X size={16} /></button></div>
            <p className="mb-3 text-sm text-slate-300">Add it to your home screen for a full-screen calculator that works offline after the first visit.</p>
            <div className="space-y-3 rounded-2xl bg-white/[.04] p-4 text-xs leading-5 text-slate-400"><p><strong className="text-slate-200">iPhone / iPad:</strong> Open this page in Safari, tap Share, then choose “Add to Home Screen”.</p><p><strong className="text-slate-200">Android:</strong> Open the browser menu and tap “Install app” or “Add to Home screen”.</p></div>
            <button onClick={() => setInstallHelp(false)} className="mt-4 w-full rounded-xl bg-violet-600 py-3 text-sm font-medium text-white">Got it</button>
          </motion.section>
        </>}
      </AnimatePresence>

      <AnimatePresence>
        {settingsOpen && <>
          <motion.button aria-label="Close settings" className="fixed inset-0 z-20 cursor-default bg-black/55 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSettingsOpen(false)} />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }} className="fixed right-0 top-0 z-30 flex h-full w-full max-w-[360px] flex-col overflow-y-auto border-l border-white/10 bg-[#11141e]/95 p-5 text-white shadow-[-20px_0_80px_rgba(0,0,0,.4)] backdrop-blur-2xl">
            <div className="mb-7 flex items-center justify-between"><div><div className="flex items-center gap-2"><Settings size={17} className="text-violet-300" /><h2 className="text-base font-semibold">{labels.settings}</h2></div><p className="mt-1 text-xs text-slate-500">Pramod calculator preferences</p></div><button onClick={() => setSettingsOpen(false)} aria-label="Close settings panel" className="grid h-9 w-9 place-items-center rounded-xl bg-white/[.06] text-slate-300 hover:bg-white/10"><X size={17} /></button></div>
            <div className="space-y-5">
              <div className="rounded-2xl border border-white/[.08] bg-white/[.035] p-4"><p className="mb-3 text-xs font-semibold text-slate-300">{labels.appearance}</p><div className="grid grid-cols-2 gap-2">{(['dark', 'light'] as const).map(value => <button key={value} onClick={() => setTheme(value)} className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs capitalize ${theme === value ? 'border-violet-400/40 bg-violet-400/10 text-violet-200' : 'border-white/[.08] text-slate-400'}`}>{value === 'dark' ? <Moon size={14} /> : <Sun size={14} />}{value === 'dark' ? (language === 'ne' ? 'रात' : 'Night') : (language === 'ne' ? 'दिन' : 'Day')}</button>)}</div></div>
              <div className="rounded-2xl border border-white/[.08] bg-white/[.035] p-4"><p className="mb-3 text-xs font-semibold text-slate-300">{labels.language}</p><div className="grid grid-cols-2 gap-2">{([{ id: 'en', name: 'English' }, { id: 'ne', name: 'नेपाली' }] as const).map(item => <button key={item.id} onClick={() => setLanguage(item.id)} className={`rounded-xl border py-3 text-xs ${language === item.id ? 'border-violet-400/40 bg-violet-400/10 text-violet-200' : 'border-white/[.08] text-slate-400'}`}>{item.name}</button>)}</div></div>
              <div className="rounded-2xl border border-white/[.08] bg-white/[.035] p-4"><p className="mb-3 text-xs font-semibold text-slate-300">{labels.fontSize}</p><div className="grid grid-cols-3 gap-2">{(['small', 'medium', 'large'] as const).map(value => <button key={value} onClick={() => setFontSize(value)} className={`rounded-xl border py-3 text-xs capitalize ${fontSize === value ? 'border-violet-400/40 bg-violet-400/10 text-violet-200' : 'border-white/[.08] text-slate-400'}`}>{value}</button>)}</div></div>
              <div className="rounded-2xl border border-white/[.08] bg-white/[.035] p-4"><p className="mb-3 text-xs font-semibold text-slate-300">Font style</p><div className="grid grid-cols-2 gap-2">{(['sans', 'mono'] as const).map(value => <button key={value} onClick={() => setFontFamily(value)} className={`rounded-xl border py-3 text-xs capitalize ${fontFamily === value ? 'border-violet-400/40 bg-violet-400/10 text-violet-200' : 'border-white/[.08] text-slate-400'}`}>{value === 'sans' ? 'Modern' : 'Monospace'}</button>)}</div></div>
              <button onClick={() => { setSettingsOpen(false); loadWeather(); }} className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] py-3 text-xs text-cyan-100"><MapPin size={14} />{labels.enableWeather}</button>
            </div>
            <p className="mt-auto pt-6 text-center text-[10px] text-slate-600">Weather uses your location only after you allow it.</p>
          </motion.aside>
        </>}
      </AnimatePresence>

      <AnimatePresence>
        {historyOpen && <>
          <motion.button aria-label="Close history" className="fixed inset-0 z-20 cursor-default bg-black/55 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHistoryOpen(false)} />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }} className="fixed right-0 top-0 z-30 flex h-full w-full max-w-[390px] flex-col border-l border-white/10 bg-[#11141e]/95 p-5 shadow-[-20px_0_80px_rgba(0,0,0,.4)] backdrop-blur-2xl">
            <div className="mb-6 flex items-center justify-between"><div><div className="flex items-center gap-2 text-white"><Clock3 size={17} className="text-violet-300" /><h2 className="text-base font-semibold">Recent calculations</h2></div><p className="mt-1 text-xs text-slate-500">Click an expression or result to reuse it</p></div><button onClick={() => setHistoryOpen(false)} aria-label="Close history panel" className="grid h-9 w-9 place-items-center rounded-xl bg-white/[.06] text-slate-300 hover:bg-white/10"><X size={17} /></button></div>
            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {history.length === 0 ? <div className="flex h-48 flex-col items-center justify-center text-center text-slate-500"><div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white/[.04]"><History size={20} /></div><p className="text-sm">No calculations yet</p><p className="mt-1 text-xs">Your recent work will show up here.</p></div> : history.map(item => <div key={item.id} className="rounded-2xl border border-white/[.07] bg-white/[.035] p-4"><button onClick={() => loadHistory(item, false)} className="block w-full truncate text-left text-sm text-slate-400 hover:text-white">{item.expression}</button><button onClick={() => loadHistory(item, true)} className="mt-2 flex w-full items-center justify-between text-left text-xl font-medium text-white hover:text-violet-200"><span className="truncate">{item.result}</span><ArrowDownToLine size={15} className="ml-2 shrink-0 text-violet-300" /></button></div>)}
            </div>
            {history.length > 0 && <button onClick={() => setHistory([])} className="mt-4 rounded-xl border border-white/10 py-3 text-xs text-slate-400 transition-colors hover:bg-white/[.05] hover:text-white">Clear history</button>}
          </motion.aside>
        </>}
      </AnimatePresence>
    </div>
  );
}
