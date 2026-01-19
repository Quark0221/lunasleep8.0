
import React, { useState, useEffect, useRef, useCallback } from 'react';

interface Props {
  stardust: number;
  onUpdateStardust: (val: number) => void;
  activeRingtone: string;
}

const INITIAL_INTERVAL = 300; // 5分钟
const PENALTY_START_INTERVAL = 30; // 违规后初始间隔 0.5min
const MIN_INTERVAL = 5; // 最短缩短到5秒

const BedtimeMonitor: React.FC<Props> = ({ stardust, onUpdateStardust, activeRingtone }) => {
  const [isActive, setIsActive] = useState(false);
  const [isReminderActive, setIsReminderActive] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(INITIAL_INTERVAL);
  const [currentCycleInterval, setCurrentCycleInterval] = useState(INITIAL_INTERVAL);
  
  const lastInteractionRef = useRef(Date.now());
  const intervalRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // 刺耳警报：使用循环的蜂鸣音
  const annoyingAudioRef = useRef<HTMLAudioElement | null>(null);

  const handleInteraction = useCallback(() => {
    lastInteractionRef.current = Date.now();
  }, []);

  const stopAlarm = useCallback(() => {
    setIsReminderActive(false);
    if (annoyingAudioRef.current) {
      annoyingAudioRef.current.pause();
      annoyingAudioRef.current.currentTime = 0;
    }
  }, []);

  const startAlarm = useCallback(() => {
    setIsReminderActive(true);
    if (annoyingAudioRef.current) {
      annoyingAudioRef.current.play().catch(e => console.log("警报被拦截:", e));
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      stopAlarm();
      setTimeRemaining(INITIAL_INTERVAL);
      setCurrentCycleInterval(INITIAL_INTERVAL);
      return;
    }

    lastInteractionRef.current = Date.now();
    
    intervalRef.current = window.setInterval(() => {
      setTimeRemaining((prev) => {
        const now = Date.now();
        const timeSinceLastInteraction = (now - lastInteractionRef.current) / 1000;

        // 如果警报正在响，监测用户是否真的放下了手机（超过10秒无操作）
        if (isReminderActive) {
          if (timeSinceLastInteraction > 10) {
            stopAlarm();
            onUpdateStardust(20); // 放下手机的即时奖励
            setCurrentCycleInterval(INITIAL_INTERVAL); // 重置回5分钟
            return INITIAL_INTERVAL;
          }
          return prev; // 警报期间不倒计时
        }

        // 正常倒计时逻辑
        if (prev <= 1) {
          // 倒计时结束，检查是否正在使用
          if (timeSinceLastInteraction < 10) {
            // 还在玩手机！启动刺耳提醒
            startAlarm();
            // 逐渐缩短下次提醒的时间
            const nextInterval = currentCycleInterval === INITIAL_INTERVAL 
              ? PENALTY_START_INTERVAL 
              : Math.max(MIN_INTERVAL, Math.floor(currentCycleInterval / 2));
            
            setCurrentCycleInterval(nextInterval);
            return nextInterval;
          } else {
            // 成功放下手机，重置并奖励
            onUpdateStardust(50);
            setCurrentCycleInterval(INITIAL_INTERVAL);
            return INITIAL_INTERVAL;
          }
        }
        return prev - 1;
      });
    }, 1000);

    window.addEventListener('mousedown', handleInteraction);
    window.addEventListener('touchstart', handleInteraction);
    window.addEventListener('scroll', handleInteraction);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      window.removeEventListener('mousedown', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      window.removeEventListener('scroll', handleInteraction);
    };
  }, [isActive, isReminderActive, onUpdateStardust, handleInteraction, startAlarm, stopAlarm, currentCycleInterval]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`soft-card p-8 relative overflow-hidden transition-all duration-300 bg-white ${isReminderActive ? 'ring-[12px] ring-red-500 bg-red-50' : ''}`}>
      {/* 刺耳的循环警报声 */}
      <audio ref={annoyingAudioRef} src="https://www.soundjay.com/buttons/beep-01a.mp3" loop />
      
      <div className="flex justify-between items-start mb-10 relative z-10">
        <div>
          <h3 className="text-2xl font-hand text-slate-800">睡前强制专注</h3>
          <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">
            {isReminderActive ? '！！！检测到手机正在使用！！！' : `当前检查周期: ${formatTime(currentCycleInterval)}`}
          </p>
        </div>
        <button 
          onClick={() => {
            // 解锁移动端音频
            if(!isActive && annoyingAudioRef.current) {
              annoyingAudioRef.current.volume = 0;
              annoyingAudioRef.current.play().then(() => {
                annoyingAudioRef.current!.pause();
                annoyingAudioRef.current!.volume = 1;
              });
            }
            setIsActive(!isActive);
          }}
          className={`px-6 py-4 sketch-border font-hand text-lg transition-all ${
            isActive ? 'bg-pink-100 text-pink-600' : 'btn-primary'
          }`}
        >
          {isActive ? '退出监督' : '开启监督'}
        </button>
      </div>

      <div className="flex flex-col items-center py-8 relative z-10">
        <div className={`w-40 h-40 sketch-border flex items-center justify-center text-6xl mb-10 transition-all duration-300 ${
          isReminderActive ? 'bg-red-500 scale-110 rotate-12' : (isActive ? 'bg-indigo-50 shadow-inner' : 'bg-slate-50 opacity-50')
        }`}>
          {isReminderActive ? '🚨' : (isActive ? '💤' : '🌙')}
        </div>

        <div className="text-center w-full">
          {isActive ? (
            <div className="space-y-4">
              <p className={`text-xl font-hand ${isReminderActive ? 'text-red-600 animate-bounce' : 'text-slate-700'}`}>
                {isReminderActive ? '警告：放下手机后警报才会停止！' : '距离下次突击检查：'}
              </p>
              {!isReminderActive && (
                <div className="text-5xl font-hand text-indigo-500 bg-white sketch-border inline-block px-10 py-4">
                  {formatTime(timeRemaining)}
                </div>
              )}
            </div>
          ) : (
            <p className="text-slate-400 font-hand text-lg">放下手机，Luna 会奖励你的坚持</p>
          )}
        </div>
      </div>

      {isReminderActive && (
        <div className="absolute inset-0 bg-red-500/20 animate-pulse pointer-events-none"></div>
      )}
    </div>
  );
};

export default BedtimeMonitor;
