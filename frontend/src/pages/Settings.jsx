import React from 'react';
import { Shield, User, Bell, Palette } from 'lucide-react';

const Settings = ({ user }) => {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="subtitle">Manage your account preferences.</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '700px' }}>
        {/* Profile Section */}
        <div className="glass-panel animate-fade-up delay-1" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <User size={18} color="var(--accent-light)" />
            <h3>Profile Information</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-input" value={user?.name || ''} readOnly style={{ opacity: 0.7 }} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input className="form-input" value={user?.email || ''} readOnly style={{ opacity: 0.7 }} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <input className="form-input" value={user?.role || 'user'} readOnly style={{ opacity: 0.7, textTransform: 'capitalize' }} />
            </div>
            <div className="form-group">
              <label>Currency</label>
              <input className="form-input" value="EGP — Egyptian Pound" readOnly style={{ opacity: 0.7 }} />
            </div>
          </div>
        </div>

        {/* Security Section */}
        <div className="glass-panel animate-fade-up delay-2" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <Shield size={18} color="var(--success)" />
            <h3>Security</h3>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>JWT Authentication</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>Your session is secured with JSON Web Tokens</div>
            </div>
            <span className="tag" style={{ color: 'var(--success)', background: 'var(--success-glow)', fontSize: '0.7rem' }}>Active</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', marginTop: '0.75rem' }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>Role-Based Access</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>Permissions are managed based on your account role</div>
            </div>
            <span className="tag" style={{ color: 'var(--accent-light)', background: 'var(--accent-subtle)', fontSize: '0.7rem' }}>Enabled</span>
          </div>
        </div>

        {/* About Section */}
        <div className="glass-panel animate-fade-up delay-3" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <Palette size={18} color="#a78bfa" />
            <h3>About FinSight</h3>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            FinSight is a personal banking analytics platform targeting the Egyptian market. Built with React.js, Node.js, PostgreSQL, and Chart.js.
            It allows users to connect bank accounts, categorise transactions automatically, and view spending analytics through interactive dashboards.
          </p>
          <div style={{ display: 'flex', gap: '2rem', marginTop: '1.25rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <div><span style={{ color: 'var(--text-secondary)' }}>Version</span> 1.0.0</div>
            <div><span style={{ color: 'var(--text-secondary)' }}>Stack</span> React · Node · SQLite · Chart.js</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
