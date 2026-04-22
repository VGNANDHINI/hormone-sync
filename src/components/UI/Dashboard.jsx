import React from 'react';
import useStore from '../../store/useStore';
import styles from './Dashboard.module.css';

function MetricRow({ label, value, unit = '', color }) {
  return (
    <div className={styles.metricRow}>
      <span className={styles.metricLabel}>{label}</span>
      <span className={styles.metricValue} style={{ color }}>{value}{unit}</span>
    </div>
  );
}

function ScoreBar({ value, label, color }) {
  return (
    <div className={styles.barWrap}>
      <div className={styles.barLabel}>{label}</div>
      <div className={styles.barBg}>
        <div className={styles.barFill} style={{ width: `${Math.round(value * 100)}%`, background: color }} />
      </div>
      <div className={styles.barVal}>{Math.round(value * 100)}%</div>
    </div>
  );
}

export default function Dashboard() {
  const { healthScore, state, weights, streak, reward, isFirebaseConnected, showDashboard, toggleDashboard, finalOutputData } = useStore();

  const scoreColor = healthScore > 70 ? '#10b981' : healthScore > 45 ? '#f97316' : '#ef4444';

  const sumW = (weights?.sleep || 1) + (weights?.stress || 1) + (weights?.activity || 1);
  const impact = {
    sleep: Math.round(((weights?.sleep || 1) / sumW) * 100),
    stress: Math.round(((weights?.stress || 1) / sumW) * 100),
    activity: Math.round(((weights?.activity || 1) / sumW) * 100),
  };

  return (
    <div className={`${styles.panel} ${showDashboard ? styles.open : styles.collapsed} glass`}>
      <button className={styles.toggle} onClick={toggleDashboard}>{showDashboard ? '◀' : '▶'}</button>

      {showDashboard && (
        <>
          <div className={styles.header}>
            <span className={styles.logo}>HormoneSync<sup>3D</sup></span>
            <div className={styles.fbStatus} title={isFirebaseConnected ? 'Firebase Connected' : 'Simulation Mode'}>
              <span className={isFirebaseConnected ? styles.dotGreen : styles.dotYellow} />
              {isFirebaseConnected ? 'Live DB' : 'Sim Mode'}
            </div>
          </div>

          <div className={styles.scoreCircle} style={{ borderColor: scoreColor, boxShadow: `0 0 20px ${scoreColor}55` }}>
            <span className={styles.scoreNum} style={{ color: scoreColor }}>{healthScore}</span>
            <span className={styles.scoreLabel}>Health Score</span>
          </div>

          <div style={{ padding: '0 15px', color: '#fff', fontSize: '14px', marginBottom: '10px' }}>
             <strong>Status:</strong> <span style={{ color: finalOutputData?.status === 'Moderate Risk' ? '#f97316' : finalOutputData?.status === 'Critical Stress/Risk' ? '#ef4444' : '#10b981' }}>{finalOutputData?.status || "Analyzing..."}</span>
          </div>

          <div className={styles.section}>
            <ScoreBar value={state.activity_score} label="Activity" color="#00e5ff" />
            <ScoreBar value={state.sleep_score} label="Sleep Quality" color="#7c3aed" />
            <ScoreBar value={1 - state.stress_score} label="Calm" color="#10b981" />
            <ScoreBar value={state.env_score} label="Environment" color="#f59e0b" />
          </div>

          <div className={styles.section} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <MetricRow label="Sleep Impact" value={impact.sleep} unit="%" color="#7c3aed" />
            <MetricRow label="Stress Impact" value={impact.stress} unit="%" color="#f43f5e" />
            <MetricRow label="Activity Impact" value={impact.activity} unit="%" color="#00e5ff" />
          </div>

          <div className={styles.section} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <MetricRow label="Heart Rate" value={state.heartRate ?? '—'} unit=" bpm" color="#ef4444" />
            <MetricRow label="SpO2" value={state.SpO2 ?? '—'} unit=" %" color="#00e5ff" />
            
            <MetricRow label="Temperature" value={state.temperature ?? '—'} unit=" °C" color="#f97316" />
            <MetricRow label="Light Level" value={state.lightLevel ?? '—'} unit=" lux" color="#f59e0b" />
            
            <MetricRow label="Movement" value={state.activityLevel ?? '—'} unit="/10" color="#3b82f6" />
            <MetricRow label="Stress Index" value={state.stressIndex ?? '—'} unit="/100" color="#10b981" />
            
            <MetricRow label="Recov. Score" value={Math.round((state.recoveryScore || 0)*100)} unit="%" color="#818cf8" />
            <MetricRow label="Therm. Comfort" value={Math.round((state.thermalComfort || 0)*100)} unit="%" color="#a855f7" />
            <MetricRow label="Circadian Score" value={Math.round((state.circadianScore || 0)*100)} unit="%" color="#10b981" />
          </div>

          {finalOutputData?.recommendations?.length > 0 && (
             <div className={styles.section} style={{ padding: '10px 15px' }}>
               <h4 style={{ margin: '0 0 10px 0', color: '#00e5ff', fontSize: '12px', textTransform: 'uppercase' }}>Recommendations</h4>
               <ul style={{ margin: 0, paddingLeft: '15px', color: '#d1d5db', fontSize: '13px' }}>
                  {finalOutputData.recommendations.map((rec, i) => (
                     <li key={i} style={{ marginBottom: '5px' }}>{rec}</li>
                  ))}
               </ul>
             </div>
          )}

          <div className={styles.footer}>
            <span>🔥 Streak: <b>{streak}</b></span>
            <span>⚡ Reward: <b style={{ color: reward >= 0 ? '#10b981' : '#ef4444' }}>{reward > 0 ? '+' : ''}{reward}</b></span>
          </div>
        </>
      )}
    </div>
  );
}
