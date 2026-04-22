import React, { useEffect } from 'react';
import Scene from './components/ThreeWorld/Scene';
import Dashboard from './components/UI/Dashboard';
import AlertOverlay from './components/UI/AlertOverlay';
import PeriodTracker from './components/UI/PeriodTracker';
import useHardwareSync from './hooks/useHardwareSync';
import { isFirebaseConnected, auth } from './lib/firebase';
import useStore from './store/useStore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import Auth from './components/UI/Auth';
import './index.css';

function AppContent() {
  useHardwareSync();
  const setFirebaseConnected = useStore(s => s.setFirebaseConnected);
  const { 
    showPeriodTracker, togglePeriodTracker
  } = useStore();

  // Fetch real-time health score for the MoonAvatar
  const healthScore = useStore(s => s.healthScore);

  useEffect(() => {
    setFirebaseConnected(isFirebaseConnected);
  }, []);

  const btnStyle = {
    background: 'rgba(0, 229, 255, 0.1)', border: '1px solid #00e5ff',
    color: '#00e5ff', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer',
    fontFamily: 'inherit', fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px', textTransform: 'uppercase'
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', background: '#030308' }}>
      <Scene />
      <Dashboard />
      <AlertOverlay />
      
      {showPeriodTracker && <PeriodTracker />}

      {/* Tracker Menu Buttons */}
      <div style={{
          position: 'fixed', top: 20, right: 20, zIndex: 10,
          display: 'flex', flexDirection: 'column', gap: '10px'
      }}>
        <button className="primary-btn" onClick={togglePeriodTracker} style={btnStyle}>
          {showPeriodTracker ? 'Close Period' : 'Log Period'}
        </button>
        <button 
          onClick={() => {
            if (auth) {
              signOut(auth).catch(err => console.error("Logout failed", err));
            }
          }} 
          style={{ ...btnStyle, borderColor: '#ef4444', color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)' }}
        >
          Logout
        </button>
      </div>

      {/* Top center title bar */}
      <div style={{
        position: 'fixed', top: 18, left: '50%', transform: 'translateX(-50%)',
        textAlign: 'center', pointerEvents: 'none', zIndex: 5,
      }}>
        <div style={{ fontSize: 11, letterSpacing: 3, color: '#00e5ff', opacity: 0.7, textTransform: 'uppercase' }}>
          PCOS Lifestyle Intelligence
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, color: '#ffffff', letterSpacing: 1 }}>
          HormoneSync <span style={{ color: '#00e5ff' }}>3D</span>
        </div>
      </div>

      {/* Bottom hint */}
      <div style={{
        position: 'fixed', bottom: 14, left: '50%', transform: 'translateX(-50%)',
        fontSize: 10, color: '#374151', letterSpacing: 1, textTransform: 'uppercase',
        pointerEvents: 'none', zIndex: 5,
      }}>
        Drag to rotate · Scroll to zoom
      </div>
    </div>
  );
}

export default function App() {
  const setUser = useStore(s => s.setUser);
  const user = useStore(s => s.user);
  const [authInitialized, setAuthInitialized] = React.useState(false);

  useEffect(() => {
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (!currentUser) {
          useStore.getState().resetData();
        }
        setUser(currentUser);
        setAuthInitialized(true);
      });
      return () => unsubscribe();
    } else {
      setAuthInitialized(true);
    }
  }, [setUser]);

  if (!authInitialized) {
    return <div style={{width:'100vw',height:'100vh',background:'#030308'}}></div>;
  }

  if (!user) {
    return <Auth />;
  }

  return <AppContent />;
}
