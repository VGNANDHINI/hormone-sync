import React, { useState, useEffect } from 'react';
import useStore from '../../store/useStore';

export default function PeriodTracker() {
  const togglePeriodTracker = useStore(s => s.togglePeriodTracker);
  const logManualData = useStore(s => s.logManualData);
  const fetchPeriodHistory = useStore(s => s.fetchPeriodHistory);
  const periodHistory = useStore(s => s.periodHistory);

  useEffect(() => {
    if (fetchPeriodHistory) fetchPeriodHistory();
  }, [fetchPeriodHistory]);

  const [activeTab, setActiveTab] = useState('calendar');
  const [selectedDates, setSelectedDates] = useState([]); // Stores 'YYYY-MM-DD'
  const [activeAlert, setActiveAlert] = useState(null); // 'food', 'water', 'exercise', 'napkins'
  const [cycleDays, setCycleDays] = useState(28);

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const years = Array.from({ length: 11 }, (_, i) => today.getFullYear() - 5 + i);

  const getDaysInMonth = (month, year) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (month, year) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentMonth, currentYear);
  const firstDay = getFirstDayOfMonth(currentMonth, currentYear);
  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const actualDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleDaySelect = (day) => {
    const newSelection = [];
    let d = new Date(currentYear, currentMonth, day);
    for (let i = 0; i < 5; i++) {
        // Adjust timezone offset to get local YYYY-MM-DD
        const offset = d.getTimezoneOffset() * 60000;
        const localISOTime = new Date(d.getTime() - offset).toISOString().split('T')[0];
        newSelection.push(localISOTime);
        d.setDate(d.getDate() + 1);
    }
    setSelectedDates(newSelection);
  };

  const daysElapsed = selectedDates.length > 0 
    ? Math.floor((new Date() - new Date(selectedDates[0])) / (1000 * 60 * 60 * 24)) 
    : 0;
  // If period hasn't started yet (future date selected), we consider it elapsed 0 for phase calculation
  const safeDaysElapsed = daysElapsed >= 0 ? daysElapsed : 0;
  const cycleDay = safeDaysElapsed % cycleDays;
  const timeToPeriod = selectedDates.length > 0 ? cycleDays - cycleDay : cycleDays;

  let cyclePhase = 'Luteal';
  if (selectedDates.length > 0) {
    const phaseRatio = cycleDay / cycleDays;
    if (phaseRatio <= 0.2) cyclePhase = 'Menstrual';
    else if (phaseRatio <= 0.5) cyclePhase = 'Follicular';
    else if (phaseRatio <= 0.6) cyclePhase = 'Ovulatory';
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedDates.length === 0) return;
    let cycleLength = cycleDays;
    let phaseRatio = cycleDay / cycleDays;
    let variability = 2; // Simple default variability
    const startDate = selectedDates[0];
    logManualData('period', { startDate, cycleLength, variability, phaseRatio, cyclePhase, cycleDay, daysLeft: timeToPeriod });
    togglePeriodTracker();
  };

  const alerts = {
    food: { title: 'FOOD', text: 'Eat fresh vegetables, fruits and proteins. To know more about foods go to “know yourself”.' },
    water: { title: 'WATER', text: 'Drink plenty of water. It will help reduce dehydration headaches and bloating.' },
    exercise: { title: 'EXERCISE', text: 'Do some exercise like light walking or other light cardio, Yoga and Pilates.' },
    napkins: { title: 'CHANGE YOUR NAPKINS', text: 'Change your napkins in every 6 hours and use hygienic napkins.' }
  };

  return (
    <div style={{
      position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
      width: '380px', background: 'rgba(10, 10, 20, 0.85)', backdropFilter: 'blur(20px)',
      border: '1px solid rgba(139, 92, 246, 0.3)', borderRadius: '24px', padding: '24px',
      color: 'white', zIndex: 100, boxShadow: '0 0 40px rgba(139, 92, 246, 0.2)',
      display: 'flex', flexDirection: 'column', gap: '16px'
    }}>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', background: 'rgba(255,255,255,0.05)', padding: '4px', borderRadius: '12px' }}>
        <button onClick={() => setActiveTab('calendar')} style={{
          flex: 1, padding: '8px', background: activeTab === 'calendar' ? 'var(--gradient-primary, linear-gradient(135deg, #a855f7 0%, #ec4899 100%))' : 'transparent',
          color: activeTab === 'calendar' ? '#fff' : '#9ca3af', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', transition: 'all 0.3s'
        }}>Calendar</button>
        <button onClick={() => setActiveTab('reminders')} style={{
          flex: 1, padding: '8px', background: activeTab === 'reminders' ? 'var(--gradient-primary, linear-gradient(135deg, #a855f7 0%, #ec4899 100%))' : 'transparent',
          color: activeTab === 'reminders' ? '#fff' : '#9ca3af', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', transition: 'all 0.3s'
        }}>Reminders</button>
      </div>

      {activeTab === 'calendar' ? (
        <div style={{ animation: 'fadeIn 0.3s' }}>
          <h2 style={{ fontSize: '18px', color: '#fff', textAlign: 'center', marginBottom: '12px' }}>Select Period Start</h2>
          
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '16px' }}>
            <select 
              value={currentMonth} 
              onChange={e => setCurrentMonth(Number(e.target.value))}
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(139, 92, 246, 0.5)', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', outline: 'none' }}
            >
              {months.map((m, i) => <option key={i} value={i} style={{color: '#000'}}>{m}</option>)}
            </select>
            
            <select 
              value={currentYear} 
              onChange={e => setCurrentYear(Number(e.target.value))}
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(139, 92, 246, 0.5)', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', outline: 'none' }}
            >
              {years.map(y => <option key={y} value={y} style={{color: '#000'}}>{y}</option>)}
            </select>

            <input 
              type="number" 
              value={cycleDays} 
              min="20" max="45"
              onChange={e => setCycleDays(Number(e.target.value))}
              title="Cycle Length (Days)"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(139, 92, 246, 0.5)', padding: '6px 12px', borderRadius: '8px', width: '60px', outline: 'none' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', marginBottom: '20px' }}>
            {['S','M','T','W','T','F','S'].map((d,i) => <div key={i} style={{textAlign:'center', fontSize:'12px', color:'#9ca3af', fontWeight: 'bold'}}>{d}</div>)}
            
            {blanks.map(b => <div key={`blank-${b}`} />)}

            {actualDays.map(day => {
              const d = new Date(currentYear, currentMonth, day);
              const offset = d.getTimezoneOffset() * 60000;
              const currentIso = new Date(d.getTime() - offset).toISOString().split('T')[0];
              
              const isSelected = selectedDates.includes(currentIso);
              const isHistorical = periodHistory.includes(currentIso);
              const isFirst = selectedDates[0] === currentIso;
              const isLast = selectedDates[selectedDates.length - 1] === currentIso;
              return (
                <div 
                  key={day} 
                  onClick={() => handleDaySelect(day)}
                  style={{
                    aspectRatio: '1/1', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isSelected ? 'var(--gradient-primary, linear-gradient(135deg, #a855f7 0%, #ec4899 100%))' : (isHistorical ? 'rgba(168, 85, 247, 0.25)' : 'rgba(255,255,255,0.05)'),
                    color: isSelected ? '#fff' : (isHistorical ? '#e879f9' : '#ccc'),
                    borderRadius: isFirst || isLast || isHistorical ? '50%' : (isSelected ? '8px' : '50%'),
                    fontSize: '12px', cursor: 'pointer', fontWeight: isSelected || isHistorical ? 'bold' : 'normal',
                    boxShadow: isSelected ? '0 0 10px rgba(168, 85, 247, 0.4)' : (isHistorical ? '0 0 15px rgba(168, 85, 247, 0.3) inset' : 'none'),
                    border: isHistorical && !isSelected ? '2px solid rgba(168, 85, 247, 0.6)' : (isSelected ? 'none' : '1px solid rgba(255,255,255,0.05)'),
                  }}>
                  {day}
                </div>
              );
            })}
          </div>
          <button onClick={handleSubmit} disabled={selectedDates.length === 0} style={{
            width: '100%', padding: '14px', background: selectedDates.length > 0 ? 'var(--gradient-primary, linear-gradient(135deg, #a855f7 0%, #ec4899 100%))' : 'rgba(255,255,255,0.1)',
            border: 'none', borderRadius: '12px', color: '#fff', fontSize: '14px',
            fontWeight: 'bold', cursor: selectedDates.length > 0 ? 'pointer' : 'not-allowed', textTransform: 'uppercase', letterSpacing: '1px', transition: 'all 0.3s'
          }}>
            Log Cycle Data
          </button>
        </div>
      ) : (
        <div style={{ animation: 'fadeIn 0.3s', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{
             width: '200px', height: '200px', borderRadius: '50%',
             background: 'var(--gradient-primary, linear-gradient(135deg, #a855f7 0%, #ec4899 100%))',
             display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
             boxShadow: '0 0 30px rgba(168, 85, 247, 0.5)', marginBottom: '24px', textAlign: 'center', padding: '20px'
          }}>
            <span style={{ fontSize: '12px', fontWeight: 'bold', letterSpacing: '2px', opacity: 0.8 }}>PERIOD IN</span>
            <span style={{ fontSize: '48px', fontWeight: '900', lineHeight: 1 }}>{timeToPeriod}</span>
            <span style={{ fontSize: '12px', fontWeight: 'bold', letterSpacing: '2px', opacity: 0.8 }}>DAYS</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', width: '100%' }}>
            {Object.entries({ food: '🥦 Food', water: '💧 Water', exercise: '🏃 Exercise', napkins: '🩸 Napkins' }).map(([key, label]) => (
              <div key={key} onClick={() => setActiveAlert(key)} style={{
                background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)',
                padding: '16px 12px', borderRadius: '16px', textAlign: 'center', cursor: 'pointer',
                transition: 'all 0.2s', color: '#fff', fontWeight: 'bold'
              }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(168, 85, 247, 0.3)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(168, 85, 247, 0.15)'}>
                {label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alert Overlay */}
      {activeAlert && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(10, 10, 20, 0.9)', backdropFilter: 'blur(8px)',
          borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, padding: '20px'
        }}>
          <div style={{
            background: 'var(--gradient-primary, linear-gradient(135deg, #a855f7 0%, #ec4899 100%))',
            padding: '24px', borderRadius: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', width: '100%'
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', color: '#fff' }}>{alerts[activeAlert].title}</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '14px', color: 'rgba(255,255,255,0.9)', lineHeight: 1.5 }}>
              {alerts[activeAlert].text}
            </p>
            <button onClick={() => setActiveAlert(null)} style={{
              width: '100%', padding: '10px', background: 'rgba(0,0,0,0.2)', border: 'none',
              color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold'
            }}>Got It</button>
          </div>
        </div>
      )}

      <button onClick={togglePeriodTracker} style={{
        position: 'absolute', top: '-15px', right: '-15px', background: 'rgba(10,10,20,0.9)',
        border: '1px solid rgba(139, 92, 246, 0.5)', color: '#fff', width: '32px', height: '32px',
        borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', boxShadow: '0 0 10px rgba(139, 92, 246, 0.3)'
      }}>✕</button>
    </div>
  );
}
