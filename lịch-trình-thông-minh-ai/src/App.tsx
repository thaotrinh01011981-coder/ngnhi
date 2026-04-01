/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  Plus, 
  Trash2, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Send,
  Loader2,
  ChevronRight,
  Bell,
  ChevronLeft,
  CalendarDays,
  CalendarRange,
  LayoutGrid,
  Edit2,
  X
} from 'lucide-react';
import { 
  format, 
  parseISO, 
  isSameDay, 
  addDays, 
  startOfDay, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  startOfMonth, 
  endOfMonth, 
  isSameMonth,
  addMonths,
  subMonths,
  subDays,
  isToday
} from 'date-fns';
import { vi } from 'date-fns/locale';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Event, AIResponse } from './types';
import { processAICommand } from './lib/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type ViewType = 'day' | 'week' | 'month';

export default function App() {
  const [events, setEvents] = useState<Event[]>(() => {
    const saved = localStorage.getItem('ai_scheduler_events');
    return saved ? JSON.parse(saved) : [];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState<ViewType>('day');
  const [aiResponse, setAiResponse] = useState<AIResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  useEffect(() => {
    localStorage.setItem('ai_scheduler_events', JSON.stringify(events));
  }, [events]);

  const handleCommand = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setAiResponse(null);

    try {
      const response = await processAICommand(input, events);
      setAiResponse(response);

      if (response.type === 'event_parsed') {
        const eventData = response.event;
        if (eventData.id) {
          // Update existing event
          setEvents(prev => prev.map(e => e.id === eventData.id ? { ...eventData, id: eventData.id! } : e));
        } else {
          // Add new event
          const newEvent: Event = {
            ...eventData as Omit<Event, 'id'>,
            id: crypto.randomUUID(),
          };
          setEvents(prev => [...prev, newEvent]);
        }
        setInput('');
        const eventDate = parseISO(eventData.date);
        setSelectedDate(eventDate);
        setView('day');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định.');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteEvent = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const updateEvent = (updated: Event) => {
    setEvents(prev => prev.map(e => e.id === updated.id ? updated : e));
    setEditingEvent(null);
  };

  const getEventsForDate = (date: Date) => {
    return events.filter(e => isSameDay(parseISO(e.date), date))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const renderMonthView = () => {
    const monthStart = startOfMonth(selectedDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { locale: vi, weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { locale: vi, weekStartsOn: 1 });
    const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold capitalize">
            {format(selectedDate, 'MMMM yyyy', { locale: vi })}
          </h2>
          <div className="flex gap-2">
            <button onClick={() => setSelectedDate(subMonths(selectedDate, 1))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><ChevronLeft className="w-5 h-5" /></button>
            <button onClick={() => setSelectedDate(new Date())} className="px-3 py-1 text-sm font-medium hover:bg-gray-100 rounded-lg transition-colors">Hôm nay</button>
            <button onClick={() => setSelectedDate(addMonths(selectedDate, 1))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-px bg-gray-200 border border-gray-200 rounded-xl overflow-hidden">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => (
            <div key={day} className="bg-gray-50 p-2 text-center text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              {day}
            </div>
          ))}
          {calendarDays.map((day, i) => {
            const dayEvents = getEventsForDate(day);
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isSelected = isSameDay(day, selectedDate);
            const isTodayDate = isToday(day);

            return (
              <div 
                key={i} 
                onClick={() => { setSelectedDate(day); setView('day'); }}
                className={cn(
                  "min-h-[100px] bg-white p-2 cursor-pointer hover:bg-gray-50 transition-colors relative",
                  !isCurrentMonth && "bg-gray-50/50 text-gray-300",
                  isSelected && "ring-2 ring-inset ring-[#1a1a1a] z-10"
                )}
              >
                <span className={cn(
                  "text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full mb-1",
                  isTodayDate && "bg-red-500 text-white",
                  isSelected && !isTodayDate && "bg-[#1a1a1a] text-white"
                )}>
                  {format(day, 'd')}
                </span>
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map(event => (
                    <div key={event.id} className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded truncate border border-blue-100">
                      {event.startTime} {event.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[9px] text-gray-400 pl-1">+{dayEvents.length - 3} thêm</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderWeekView = () => {
    const startDate = startOfWeek(selectedDate, { locale: vi, weekStartsOn: 1 });
    const weekDays = eachDayOfInterval({ start: startDate, end: addDays(startDate, 6) });

    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">
            Tuần {format(startDate, 'd/M')} - {format(addDays(startDate, 6), 'd/M/yyyy')}
          </h2>
          <div className="flex gap-2">
            <button onClick={() => setSelectedDate(subDays(selectedDate, 7))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><ChevronLeft className="w-5 h-5" /></button>
            <button onClick={() => setSelectedDate(new Date())} className="px-3 py-1 text-sm font-medium hover:bg-gray-100 rounded-lg transition-colors">Hôm nay</button>
            <button onClick={() => setSelectedDate(addDays(selectedDate, 7))} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-4">
          {weekDays.map((day, i) => {
            const dayEvents = getEventsForDate(day);
            const isTodayDate = isToday(day);
            const isSelected = isSameDay(day, selectedDate);

            return (
              <div 
                key={i} 
                onClick={() => { setSelectedDate(day); setView('day'); }}
                className={cn(
                  "flex flex-col gap-3 p-3 rounded-2xl border transition-all cursor-pointer",
                  isSelected ? "bg-gray-50 border-gray-200" : "border-transparent hover:bg-gray-50"
                )}
              >
                <div className="text-center">
                  <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">
                    {format(day, 'EEE', { locale: vi })}
                  </div>
                  <div className={cn(
                    "text-lg font-bold w-10 h-10 flex items-center justify-center rounded-full mx-auto",
                    isTodayDate ? "bg-red-500 text-white" : isSelected ? "bg-[#1a1a1a] text-white" : ""
                  )}>
                    {format(day, 'd')}
                  </div>
                </div>
                <div className="space-y-2">
                  {dayEvents.map(event => (
                    <div key={event.id} className="p-2 bg-white rounded-xl border border-gray-100 shadow-sm text-[11px]">
                      <div className="font-bold text-gray-900 truncate">{event.title}</div>
                      <div className="text-gray-500">{event.startTime}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDayView = () => {
    const filteredEvents = getEventsForDate(selectedDate);
    const startDate = startOfWeek(new Date(), { locale: vi, weekStartsOn: 1 });
    const days = Array.from({ length: 7 }, (_, i) => addDays(startDate, i));

    return (
      <div className="space-y-6">
        {/* Date Selector */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4 px-2">
            <h2 className="font-medium flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              Lịch trình ngày
            </h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {days.map((day) => {
              const isSelected = isSameDay(day, selectedDate);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    "flex-shrink-0 w-14 h-20 rounded-xl flex flex-col items-center justify-center transition-all",
                    isSelected 
                      ? "bg-[#1a1a1a] text-white shadow-lg scale-105" 
                      : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                  )}
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider mb-1">
                    {format(day, 'EEE', { locale: vi })}
                  </span>
                  <span className="text-xl font-bold">
                    {format(day, 'd')}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Event List */}
        <section className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredEvents.length > 0 ? (
              filteredEvents.map((event) => (
                <motion.div
                  key={event.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:border-gray-300 transition-all flex items-start gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-gray-50 flex flex-col items-center justify-center flex-shrink-0 text-gray-400 group-hover:bg-[#1a1a1a] group-hover:text-white transition-colors">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-lg truncate">{event.title}</h3>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setEditingEvent(event)}
                          className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => deleteEvent(event.id)}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {event.startTime} - {event.endTime}
                      </div>
                      {event.location && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" />
                          {event.location}
                        </div>
                      )}
                    </div>
                    {event.description && (
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">{event.description}</p>
                    )}
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="bg-white rounded-2xl p-12 shadow-sm border border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400">
                <CalendarIcon className="w-12 h-12 mb-4 opacity-20" />
                <p>Không có sự kiện nào trong ngày này.</p>
                <p className="text-sm">Hãy thử nhập "Họp lúc 9h sáng" bên dưới.</p>
              </div>
            )}
          </AnimatePresence>
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-[#1a1a1a] selection:text-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#1a1a1a] rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-semibold text-lg tracking-tight">Lịch Trình AI</h1>
          </div>
          
          {/* View Switcher */}
          <div className="flex bg-gray-100 p-1 rounded-xl">
            <button 
              onClick={() => setView('day')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all",
                view === 'day' ? "bg-white shadow-sm text-[#1a1a1a]" : "text-gray-500 hover:text-gray-700"
              )}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Ngày
            </button>
            <button 
              onClick={() => setView('week')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all",
                view === 'week' ? "bg-white shadow-sm text-[#1a1a1a]" : "text-gray-500 hover:text-gray-700"
              )}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              Tuần
            </button>
            <button 
              onClick={() => setView('month')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all",
                view === 'month' ? "bg-white shadow-sm text-[#1a1a1a]" : "text-gray-500 hover:text-gray-700"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Tháng
            </button>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="hidden sm:inline">{format(new Date(), 'EEEE, d MMMM', { locale: vi })}</span>
            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Calendar Views */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={view + selectedDate.toISOString()}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              {view === 'day' && renderDayView()}
              {view === 'week' && renderWeekView()}
              {view === 'month' && renderMonthView()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column: AI Assistant */}
        <div className="lg:col-span-4 space-y-6">
          {/* AI Input */}
          <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
            <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              Trợ lý AI
            </h2>
            <form onSubmit={handleCommand} className="relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ví dụ: 'Họp với team lúc 2h chiều mai tại văn phòng'..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a1a] focus:border-transparent transition-all resize-none h-32"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleCommand();
                  }
                }}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="absolute bottom-4 right-4 p-2 bg-[#1a1a1a] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 active:scale-95 transition-all"
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </form>

            {/* AI Feedback Area */}
            <div className="mt-6">
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-start gap-3 text-red-700 text-sm mb-4"
                  >
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <p>{error}</p>
                  </motion.div>
                )}

                {aiResponse && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    {aiResponse.type === 'event_parsed' && (
                      <div className="bg-green-50 border border-green-100 rounded-2xl p-4 flex items-start gap-3 text-green-800 text-sm">
                        <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                        <div>
                          <p className="font-semibold">Đã thêm sự kiện!</p>
                          <p className="opacity-80">"{aiResponse.event.title}" vào lúc {aiResponse.event.startTime}.</p>
                        </div>
                      </div>
                    )}

                    {aiResponse.type === 'conflict_analysis' && (
                      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-amber-800 font-semibold mb-3">
                          <AlertCircle className="w-5 h-5" />
                          Phát hiện xung đột
                        </div>
                        <div className="space-y-3">
                          {aiResponse.conflicts.map((c, i) => (
                            <div key={i} className="text-sm text-amber-700 bg-white/50 p-3 rounded-lg border border-amber-200/50">
                              <p className="font-medium">{c.event1} vs {c.event2}</p>
                              <p className="opacity-80">{c.reason}</p>
                            </div>
                          ))}
                          <div className="pt-2 border-t border-amber-200 text-sm text-amber-900 italic">
                            <p className="font-medium mb-1">Gợi ý:</p>
                            {aiResponse.suggestion}
                          </div>
                        </div>
                      </div>
                    )}

                    {aiResponse.type === 'daily_summary' && (
                      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-blue-800 font-semibold mb-3">
                          <CalendarIcon className="w-5 h-5" />
                          Tóm tắt ngày
                        </div>
                        <p className="text-sm text-blue-900 mb-4 leading-relaxed">{aiResponse.summary}</p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-blue-800 uppercase tracking-wider">Điểm nổi bật:</p>
                          {aiResponse.highlights.map((h, i) => (
                            <div key={i} className="flex items-center gap-2 text-sm text-blue-700">
                              <ChevronRight className="w-4 h-4" />
                              {h}
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 pt-4 border-t border-blue-200 text-sm font-medium text-blue-800">
                          💡 {aiResponse.advice}
                        </div>
                      </div>
                    )}

                    {aiResponse.type === 'smart_reminder' && (
                      <div className="bg-purple-50 border border-purple-100 rounded-2xl p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-purple-800 font-semibold mb-3">
                          <Bell className="w-5 h-5" />
                          Lời nhắc thông minh
                        </div>
                        <div className="space-y-3">
                          {aiResponse.reminders.map((r, i) => (
                            <div key={i} className="flex items-start gap-3 bg-white/50 p-3 rounded-lg border border-purple-200/50">
                              <div className="text-xs font-bold text-purple-600 bg-purple-100 px-2 py-1 rounded">
                                {r.time}
                              </div>
                              <p className="text-sm text-purple-900">{r.message}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Tips / Suggestions */}
            {!aiResponse && !isLoading && (
              <div className="mt-6 pt-6 border-t border-gray-100">
                <p className="text-xs font-bold uppercase tracking-widest mb-4 text-gray-400">Gợi ý câu lệnh</p>
                <ul className="space-y-3 text-sm text-gray-500">
                  <li className="flex items-center gap-2 cursor-pointer hover:text-[#1a1a1a] transition-colors" onClick={() => setInput("Tóm tắt ngày mai của tôi")}>
                    <ChevronRight className="w-4 h-4" />
                    "Tóm tắt ngày mai của tôi"
                  </li>
                  <li className="flex items-center gap-2 cursor-pointer hover:text-[#1a1a1a] transition-colors" onClick={() => setInput("Kiểm tra xung đột lịch trình")}>
                    <ChevronRight className="w-4 h-4" />
                    "Kiểm tra xung đột lịch trình"
                  </li>
                </ul>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingEvent(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-xl font-bold">Chỉnh sửa sự kiện</h2>
                <button 
                  onClick={() => setEditingEvent(null)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (editingEvent) updateEvent(editingEvent);
                }}
                className="p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Tiêu đề</label>
                  <input
                    type="text"
                    value={editingEvent.title}
                    onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Ngày</label>
                    <input
                      type="date"
                      value={editingEvent.date}
                      onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Bắt đầu</label>
                      <input
                        type="time"
                        value={editingEvent.startTime}
                        onChange={(e) => setEditingEvent({ ...editingEvent, startTime: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Kết thúc</label>
                      <input
                        type="time"
                        value={editingEvent.endTime}
                        onChange={(e) => setEditingEvent({ ...editingEvent, endTime: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]"
                        required
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Địa điểm</label>
                  <input
                    type="text"
                    value={editingEvent.location || ''}
                    onChange={(e) => setEditingEvent({ ...editingEvent, location: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Mô tả</label>
                  <textarea
                    value={editingEvent.description || ''}
                    onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a1a1a] h-24 resize-none"
                  />
                </div>
                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingEvent(null)}
                    className="flex-1 px-4 py-3 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-[#1a1a1a] text-white font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg"
                  >
                    Lưu thay đổi
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
