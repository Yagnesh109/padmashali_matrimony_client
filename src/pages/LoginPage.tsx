import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Eye, EyeOff, Lock, Phone, User } from 'lucide-react';
import { apiClient, ApiException } from '../services/apiClient';
import { useLanguage } from '../services/i18n';
import type { UserRole } from '../types/models';

export const LoginPage: React.FC<{
  onSuccess: (role: UserRole, requiresConsent: boolean) => void;
}> = ({ onSuccess }) => {
  const { tr } = useLanguage();
  const [visitorMode, setVisitorMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchingNames, setSearchingNames] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [hoveredSuggestion, setHoveredSuggestion] = useState<string | null>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const renderHighlightedName = (name: string, query: string) => {
    const tokens = Array.from(
      new Set(query.trim().toLowerCase().split(/\s+/).filter(Boolean)),
    ).sort((a, b) => b.length - a.length);
    if (tokens.length === 0) return name;
    const pattern = tokens
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|');
    const regex = new RegExp(`(${pattern})`, 'gi');
    const parts = name.split(regex);
    if (parts.length === 1) return name;
    return parts.map((part, idx) =>
      tokens.some((t) => part.toLowerCase() === t) ? (
        <mark
          key={idx}
          style={{
            background: '#FEF08A',
            color: '#1E3A8A',
            fontWeight: 700,
            padding: '0 2px',
            borderRadius: 3,
          }}
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      ),
    );
  };
  const selectedFromListRef = useRef(false);

  useEffect(() => {
    if (visitorMode) {
      setSuggestions([]);
      setShowSuggestions(false);
      setHasSearched(false);
      setSearchingNames(false);
      return;
    }
    if (selectedFromListRef.current) {
      selectedFromListRef.current = false;
      return;
    }
    const q = username.trim();
    if (!q) {
      setSuggestions([]);
      setShowSuggestions(false);
      setHasSearched(false);
      setSearchingNames(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchingNames(true);
      try {
        const names = await apiClient.searchNames(q);
        setSuggestions(names);
        setHasSearched(true);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
        setHasSearched(true);
        setShowSuggestions(true);
      } finally {
        setSearchingNames(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [username, visitorMode]);

  const handleDatePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;
    const [yyyy, mm, dd] = val.split('-');
    if (dd && mm && yyyy) {
      setPassword(`${dd}-${mm}-${yyyy}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError(
        visitorMode
          ? tr('Please enter both mobile number and password.')
          : tr('Please enter both full name (Fname Mname Lname) and birth date.')
      );
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const role = await apiClient.login(username.trim(), password);
      onSuccess(role, apiClient.requiresConsent);
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.message);
      } else {
        setError(tr('Unable to reach server. Check your network or server URL.'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 24px',
        background: 'linear-gradient(180deg, #F6F8FF 0%, #EAEFFF 50%, #D7DFFE 100%)',
      }}
    >
      <div style={{ maxWidth: 380, width: '100%', position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            pointerEvents: 'none',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <img
            src="/images/app_logo.png"
            alt="Namo Matrimony"
            style={{
              height: 290,
              objectFit: 'contain',
              opacity: 0.42,
              WebkitMaskImage:
                'linear-gradient(to bottom, black 0%, black 58%, transparent 100%)',
              maskImage:
                'linear-gradient(to bottom, black 0%, black 58%, transparent 100%)',
            }}
          />
        </div>

        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div style={{ height: 154 }} />

          <h1
            style={{
              margin: 0,
              fontSize: 25,
              fontWeight: 800,
              letterSpacing: -0.3,
              color: '#1B2778',
              textAlign: 'center',
            }}
          >
            {tr('Namo Matrimony')}
          </h1>
          <div
            style={{
              width: 68,
              height: 3,
              marginTop: 8,
              marginBottom: 26,
              borderRadius: 999,
              background:
                'linear-gradient(90deg, transparent 0%, #F59E0B 50%, transparent 100%)',
            }}
          />

          <div
            style={{
              width: '100%',
              padding: '24px 20px 22px',
              background: 'rgba(255, 255, 255, 0.94)',
              borderRadius: 24,
              border: '1px solid rgba(255, 255, 255, 0.8)',
              boxShadow: '0 14px 28px rgba(27, 39, 120, 0.12)',
            }}
          >
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ position: 'relative' }}>
                {visitorMode ? (
                  <Phone
                    size={19}
                    color="#1B2778"
                    style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
                  />
                ) : (
                  <User
                    size={19}
                    color="#1B2778"
                    style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
                  />
                )}
                <input
                  type={visitorMode ? 'tel' : 'text'}
                  inputMode={visitorMode ? 'numeric' : undefined}
                  maxLength={visitorMode ? 10 : undefined}
                  className="input-field"
                  style={{
                    paddingLeft: 42,
                    borderRadius: 14,
                    borderColor: '#DCE3F4',
                    background: '#FFFFFF',
                  }}
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      visitorMode
                        ? e.target.value.replace(/\D/g, '').slice(0, 10)
                        : e.target.value
                    )
                  }
                  onFocus={() => {
                    if (!visitorMode && username.trim() && (suggestions.length > 0 || hasSearched)) {
                      setShowSuggestions(true);
                    }
                  }}
                  onBlur={() => {
                    window.setTimeout(() => setShowSuggestions(false), 180);
                  }}
                  placeholder={
                    visitorMode
                      ? tr('Username')
                      : tr('Full Name (Fname Mname Lname)')
                  }
                  autoComplete="off"
                />
                {!visitorMode && showSuggestions && username.trim() && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: 0,
                      right: 0,
                      zIndex: 30,
                      background: '#F1F5F9',
                      border: '1.5px solid #94A3B8',
                      borderRadius: 12,
                      boxShadow: '0 12px 28px rgba(15, 23, 42, 0.18)',
                      maxHeight: 200,
                      overflowY: 'auto',
                    }}
                  >
                    {searchingNames ? (
                      <div style={{ padding: '10px 14px', fontSize: 13, color: '#334155', fontWeight: 500 }}>
                        {tr('Searching...')}
                      </div>
                    ) : suggestions.length > 0 ? (
                      suggestions.map((name, idx) => {
                        const isHovered = hoveredSuggestion === name;
                        return (
                          <button
                            key={name}
                            type="button"
                            onMouseEnter={() => setHoveredSuggestion(name)}
                            onMouseLeave={() => setHoveredSuggestion(null)}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectedFromListRef.current = true;
                              setUsername(name);
                              setSuggestions([]);
                              setShowSuggestions(false);
                              setHoveredSuggestion(null);
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '10px 14px',
                              border: 'none',
                              borderBottom: '1px solid #CBD5E1',
                              background: isHovered
                                ? '#DBEAFE'
                                : idx % 2 === 0
                                  ? '#F8FAFC'
                                  : '#EFF6FF',
                              color: isHovered ? '#1E3A8A' : '#0F172A',
                              fontSize: 13.5,
                              fontWeight: 500,
                              cursor: 'pointer',
                              transition: 'background 0.12s ease',
                            }}
                          >
                            {renderHighlightedName(name, username)}
                          </button>
                        );
                      })
                    ) : (
                      <div style={{ padding: '10px 14px', fontSize: 13, color: '#334155', fontWeight: 500 }}>
                        {tr('No record found')}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ position: 'relative' }}>
                {visitorMode ? (
                  <Lock
                    size={19}
                    color="#1B2778"
                    style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
                  />
                ) : (
                  <Calendar
                    size={19}
                    color="#1B2778"
                    style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
                  />
                )}
                <input
                  type={showPass ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={10}
                  className="input-field"
                  style={{
                    paddingLeft: 42,
                    paddingRight: visitorMode ? 42 : 78,
                    borderRadius: 14,
                    borderColor: '#DCE3F4',
                    background: '#FFFFFF',
                  }}
                  value={password}
                  onChange={(e) => {
                    if (visitorMode) {
                      setPassword(e.target.value.replace(/\D/g, '').slice(0, 10));
                      return;
                    }
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
                    let formatted = digits;
                    if (digits.length > 4) {
                      formatted = `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
                    } else if (digits.length > 2) {
                      formatted = `${digits.slice(0, 2)}-${digits.slice(2)}`;
                    }
                    setPassword(formatted);
                  }}
                  placeholder={visitorMode ? tr('Password') : tr('DD-MM-YYYY')}
                  autoComplete="current-password"
                />
                {!visitorMode && (
                  <>
                    <input
                      ref={dateInputRef}
                      type="date"
                      onChange={handleDatePick}
                      tabIndex={-1}
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        right: 42,
                        top: '50%',
                        width: 1,
                        height: 1,
                        opacity: 0,
                        pointerEvents: 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const input = dateInputRef.current;
                        if (!input) return;
                        if (typeof input.showPicker === 'function') {
                          input.showPicker();
                        } else {
                          input.click();
                        }
                      }}
                      aria-label="Pick date"
                      style={{
                        position: 'absolute',
                        right: 40,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 0,
                        cursor: 'pointer',
                        color: '#1B2778',
                        padding: 4,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <Calendar size={18} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={
                    visitorMode
                      ? showPass
                        ? 'Hide password'
                        : 'Show password'
                      : showPass
                        ? 'Hide date of birth'
                        : 'Show date of birth'
                  }
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 0,
                    cursor: 'pointer',
                    color: '#1B2778',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showPass ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              {error && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#DC2626',
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  fontSize: 15,
                  fontWeight: 700,
                  borderRadius: 14,
                  background: '#1B2778',
                  color: '#FFFFFF',
                  marginTop: 4,
                  boxShadow: '0 3px 0 #F59E0B',
                }}
              >
                {loading ? '...' : tr('Continue')}
              </button>
            </form>
          </div>

          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => {
                setVisitorMode((prev) => !prev);
                setUsername('');
                setPassword('');
                setError(null);
                setSuggestions([]);
                setShowSuggestions(false);
                setShowPass(false);
              }}
              style={{
                background: 'none',
                border: 0,
                padding: '4px 8px',
                fontSize: 13.5,
                fontWeight: 700,
                color: '#1B2778',
                cursor: 'pointer',
                textDecoration: 'underline',
                textUnderlineOffset: 3,
              }}
            >
              {visitorMode ? tr('Back to Bride / Groom Login') : tr('Are you a Visitor?')}
            </button>
          </div>

          <p
            style={{
              marginTop: 10,
              fontSize: 12.5,
              color: '#64748B',
              textAlign: 'center',
            }}
          >
            Need access? Contact{' '}
            <a
              href="tel:9820724449"
              style={{
                color: '#1B2778',
                fontWeight: 700,
                textDecoration: 'underline',
                textUnderlineOffset: 2,
              }}
            >
              support
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
};
