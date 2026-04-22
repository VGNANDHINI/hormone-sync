import React from 'react';
import useStore from '../../store/useStore';
import styles from './AlertOverlay.module.css';

const SEVERITY_CONFIG = {
  high:    { color: '#ef4444', icon: '⚡', bg: 'rgba(239,68,68,0.12)' },
  warning: { color: '#f97316', icon: '⚠️', bg: 'rgba(249,115,22,0.12)' },
  info:    { color: '#00e5ff', icon: '💡', bg: 'rgba(0,229,255,0.10)' },
  success: { color: '#10b981', icon: '✅', bg: 'rgba(16,185,129,0.10)' },
};

function AlertCard({ alert, onDismiss }) {
  const cfg = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info;
  return (
    <div className={styles.card} style={{ borderColor: cfg.color, background: cfg.bg }}>
      <span className={styles.icon}>{cfg.icon}</span>
      <span className={styles.msg}>{alert.message}</span>
      <button className={styles.dismiss} style={{ color: cfg.color }} onClick={() => onDismiss(alert.id)}>✕</button>
    </div>
  );
}

export default function AlertOverlay() {
  const alerts = useStore(s => s.alerts);
  const dismissAlert = useStore(s => s.dismissAlert);

  if (!alerts || alerts.length === 0) return null;

  return (
    <div className={styles.overlay}>
      {alerts.slice(-4).map(a => <AlertCard key={a.id} alert={a} onDismiss={dismissAlert} />)}
    </div>
  );
}
