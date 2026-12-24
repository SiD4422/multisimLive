import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ChevronRight, Layers, Trash2, GitFork } from 'lucide-react';
import type { CommunityCircuit } from '../lib/firebase';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../contexts/useTheme';
import { AuthModal } from '../components/AuthModal';
import { formatForkAttributionLabel } from '../utils/forkAttribution';
import {
  CURATED_COMMUNITY_CATEGORIES,
  CURATED_COMMUNITY_COUNT,
  filterCommunityCircuits,
  formatCommunityCategoryLabel,
  isSeededCommunityCircuitId,
  mergeCommunityCircuits,
} from '../utils/communityCatalog';
import SEO from '../components/SEO';
import { EXAMPLES } from '../data/circuitExamples';

const ANALYSIS_COLORS = {
  acSweep: '#0ea5e9',
  transient: '#16a34a',
  dcSweep: '#f59e0b'
};

const CATEGORIES = ['All', 'Filters', 'Rectifiers', 'Amplifiers', 'Power', 'Switching', 'Sources'];

const DIFFICULTY_COLOR: Record<string, string> = {
  Beginner: '#16a34a',
  Intermediate: '#d97706',
  Advanced: '#dc2626',
};

export default function CircuitsPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const C = {
    bgApp: isDark ? '#060a08' : '#f8fafc',
    bgCard: isDark ? '#0d1a12' : '#ffffff',
    textPrimary: isDark ? '#f1f5f9' : '#0f172a',
    textSecondary: isDark ? '#94a3b8' : '#475569',
    textMuted: isDark ? '#64748b' : '#94a3b8',
    border: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    
    primary: '#16a34a',
    primaryHover: '#15803d',
    primaryLight: isDark ? 'rgba(74,222,128,0.15)' : 'rgba(22,163,74,0.1)',
    ...ANALYSIS_COLORS
  };
  
  const [activeCategory, setActiveCategory] = useState('All');
  const [communityCategory, setCommunityCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [hovered, setHovered] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'featured' | 'community'>('featured');
  const [communityCircuits, setCommunityCircuits] = useState<CommunityCircuit[]>([]);
  const [communityLoading, setCommunityLoading] = useState(false);
  const [communityError, setCommunityError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [forkingId, setForkingId] = useState<string | null>(null);
  const [pendingForkCircuit, setPendingForkCircuit] = useState<CommunityCircuit | null>(null);
  const communityLoadedRef = useRef(false);

  const executeForkToAccount = async (circuit: CommunityCircuit) => {
    setForkingId(circuit.id);
    setCommunityError('');
    try {
      const { forkCircuitToAccount } = await import('../utils/cloudSync');
      const { stateJson } = await forkCircuitToAccount({
        sourceCircuitId: circuit.id,
        sourceName: circuit.name,
        sourceAuthor: circuit.authorName,
        sourceType: 'community',
        circuitData: circuit.circuitData,
      });
      try {
        sessionStorage.setItem('nodesim-pending-circuit', stateJson);
      } catch {
        // sessionStorage unavailable in restricted contexts
      }
      navigate('/simulator');
    } catch {
      setCommunityError('Failed to fork circuit into your account. Please try again.');
    } finally {
      setForkingId(null);
    }
  };

  const handleForkClick = (circuit: CommunityCircuit) => {
    if (!user) {
      setPendingForkCircuit(circuit);
      return;
    }
    void executeForkToAccount(circuit);
  };

  const handleDeleteCommunityCircuit = async (circuitId: string, circuitName: string) => {
    if (!window.confirm(`Delete "${circuitName}" from the community gallery?`)) return;
    setDeletingId(circuitId);
    try {
      const { deleteCommunityCircuit } = await import('../lib/firebase');
      await deleteCommunityCircuit(circuitId);
      setCommunityCircuits((prev) => prev.filter((c) => c.id !== circuitId));
    } catch {
      setCommunityError('Failed to delete circuit. Please verify you are signed in as the author.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenCommunityTab = () => {
    setActiveTab('community');
    if (communityLoadedRef.current || communityLoading) return;
    setCommunityLoading(true);
    setCommunityError('');
    Promise.allSettled([
      import('../data/curatedCommunityCircuits').then((m) => m.CURATED_COMMUNITY_CIRCUITS),
      import('../lib/firebase').then(({ getCommunityCircuits }) => getCommunityCircuits(100)),
    ])
      .then(([curatedResult, liveResult]) => {
        const curated = curatedResult.status === 'fulfilled' ? curatedResult.value : [];
        const live = liveResult.status === 'fulfilled' ? liveResult.value : [];
        const merged = mergeCommunityCircuits(live, curated);
        setCommunityCircuits(merged);
        communityLoadedRef.current = true;
        if (liveResult.status === 'rejected' && curated.length === 0) {
          setCommunityError('Failed to load community circuits.');
        }
      })
      .catch(() => setCommunityError('Failed to load community circuits.'))
      .finally(() => setCommunityLoading(false));
  };

  const communityFiltered = filterCommunityCircuits(communityCircuits, communityCategory, search);

  const filtered = EXAMPLES.filter(ex => {
    const matchCat = activeCategory === 'All' || ex.category === activeCategory;
    const q = search.toLowerCase();
    const matchSearch = !q || ex.name.toLowerCase().includes(q)
      || ex.description.toLowerCase().includes(q)
      || ex.components.some(c => c.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });



  return (
    <>
      <SEO 
        title="Example Circuits & SPICE Templates Library | NodeSim" 
        description="Browse 24+ free SPICE circuit templates in NodeSim: 555 timers, op-amps, filters, rectifiers, and buck converters — launch in Chrome with zero login."
        url="https://www.nodesimapp.com/circuits"
        faqs={[
          {
            question: 'Are all 24+ NodeSim SPICE circuit templates free with no login?',
            answer: 'Yes. Every pre-wired template—including RC/RLC filters, op-amps, 555 timers, BJT/MOSFET stages, bridge rectifiers, and buck converters—runs locally in your browser via @o.z/ngspice-wasm with zero account or part caps.',
          },
          {
            question: 'Can I customize components or export circuits to LTspice and KiCad?',
            answer: 'Yes. After clicking Open in Simulator, you can edit component values, add AC/Transient/Noise/Step probes, import LTspice .asc schematics or .lib models, and export .cir SPICE netlists, KiCad .net netlists, or IEEE PDF lab reports.',
          },
        ]}
        canonical="https://www.nodesimapp.com/circuits"
        keywords={['circuit templates', 'spice example circuits', '555 timer schematic', 'op amp circuit examples', 'low pass filter spice', 'bridge rectifier simulation', 'multisim circuit library']}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Circuits', path: '/circuits' }
        ]}
      />
      <div style={{
        minHeight: '100vh',
        backgroundColor: C.bgApp,
      padding: '80px 20px 60px',
      color: C.textPrimary,
      fontFamily: "'Outfit', sans-serif",
    }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        
        {/* ── Header ── */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 64, height: 64, borderRadius: 16,
            background: C.primaryLight,
            color: C.primary,
            marginBottom: 20,
          }}>
            <Layers size={32} />
          </div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 700, margin: '0 0 16px' }}>
            Circuit Library
          </h1>
          <p style={{ fontSize: '1.1rem', color: C.textSecondary, maxWidth: 600, margin: '0 auto', lineHeight: 1.6 }}>
            Explore our collection of fully functional, simulation-ready electronic circuits. Click any card to load it directly into the NodeSim simulator.
          </p>
        </div>

        {/* ── Search & Filters ── */}
        <div style={{
          background: C.bgCard,
          border: `1px solid ${C.border}`,
          borderRadius: 16,
          padding: 20,
          marginBottom: 32,
          display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 250px' }}>
            <Search size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: C.textMuted }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, component…"
              style={{
                width: '100%', padding: '12px 16px 12px 46px',
                backgroundColor: isDark ? '#0a140e' : '#f8fafc',
                border: `1px solid ${C.border}`,
                borderRadius: 12, color: C.textPrimary, fontSize: 15,
                outline: 'none', boxSizing: 'border-box',
                transition: 'border-color 0.2s',
                fontFamily: 'inherit',
              }}
              onFocus={e => {
                e.target.style.borderColor = C.primary;
              }}
              onBlur={e => {
                e.target.style.borderColor = C.border;
              }}
            />
          </div>

          {/* Category pills */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {activeTab === 'featured'
              ? CATEGORIES.map((cat: string) => {
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      style={{
                        padding: '10px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                        cursor: 'pointer', transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        background: isActive ? C.primary : 'transparent',
                        color: isActive ? '#fff' : C.textSecondary,
                        border: `1px solid ${isActive ? C.primary : C.border}`,
                        boxShadow: isActive ? `0 4px 14px rgba(22,163,74,0.3)` : 'none',
                        transform: isActive ? 'translateY(-1px)' : 'none',
                      }}
                      onMouseEnter={e => {
                        if (!isActive) e.currentTarget.style.backgroundColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
                      }}
                      onMouseLeave={e => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      {cat}
                    </button>
                  );
                })
              : CURATED_COMMUNITY_CATEGORIES.map((cat) => {
                  const isActive = communityCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setCommunityCategory(cat.id)}
                      style={{
                        padding: '10px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                        cursor: 'pointer', transition: 'all 0.2s ease',
                        fontFamily: 'inherit',
                        background: isActive ? C.primary : 'transparent',
                        color: isActive ? '#fff' : C.textSecondary,
                        border: `1px solid ${isActive ? C.primary : C.border}`,
                        boxShadow: isActive ? `0 4px 14px rgba(22,163,74,0.3)` : 'none',
                        transform: isActive ? 'translateY(-1px)' : 'none',
                      }}
                      onMouseEnter={e => {
                        if (!isActive) e.currentTarget.style.backgroundColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
                      }}
                      onMouseLeave={e => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      {cat.label}
                    </button>
                  );
                })}
          </div>
        </div>

        {/* ── Grid ── */}
        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: 0, background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', borderRadius: 10, padding: 4, marginBottom: 24, width: 'fit-content' }}>
          <button
            onClick={() => setActiveTab('featured')}
            style={{ padding: '8px 20px', borderRadius: 7, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
              background: activeTab === 'featured' ? '#16a34a' : 'transparent',
              color: activeTab === 'featured' ? '#fff' : C.textSecondary }}
          >⭐ Featured ({EXAMPLES.length})</button>
          <button
            onClick={handleOpenCommunityTab}
            style={{ padding: '8px 20px', borderRadius: 7, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
              background: activeTab === 'community' ? '#16a34a' : 'transparent',
              color: activeTab === 'community' ? '#fff' : C.textSecondary }}
          >🌐 Community ({communityCircuits.length > 0 ? communityCircuits.length : `${CURATED_COMMUNITY_COUNT}+`})</button>
        </div>

        {activeTab === 'featured' && (
          filtered.length === 0 ? (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', padding: '100px 20px',
            color: C.textMuted, gap: 16,
          }}>
            <Search size={48} />
            <p style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>No circuits found</p>
            <p style={{ margin: 0, fontSize: 16 }}>Try adjusting your search or filter</p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: 20,
          }}>
            {filtered.map(ex => {
              const isHov = hovered === ex.id;
              const { Icon: IconComp } = ex;
              return (
                <Link
                  key={ex.id}
                  to={`/circuits/${ex.id}`}
                  onMouseEnter={() => setHovered(ex.id)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    display: 'block',
                    textDecoration: 'none',
                    borderRadius: 16, overflow: 'hidden', cursor: 'pointer',
                    border: `1px solid ${isHov ? ex.accent : C.border}`,
                    backgroundColor: C.bgCard,
                    transition: 'all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
                    transform: isHov ? 'translateY(-4px)' : 'translateY(0)',
                    boxShadow: isHov
                      ? `0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px ${ex.accent}20`
                      : '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
                  }}
                >
                  {/* Accent top bar */}
                  <div style={{
                    height: 5,
                    backgroundColor: ex.accent,
                    opacity: isHov ? 1 : 0.8,
                    transition: 'all 0.3s ease',
                  }} />

                  <div style={{ padding: '24px' }}>
                    {/* Icon + badges */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: 12,
                        backgroundColor: `${ex.accent}15`,
                        color: ex.accent,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'transform 0.3s ease, background-color 0.3s ease',
                        transform: isHov ? 'scale(1.05)' : 'scale(1)',
                        flexShrink: 0,
                      }}>
                        <IconComp size={24} />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, padding: '3px 9px',
                          borderRadius: 20, letterSpacing: '0.5px', textTransform: 'uppercase',
                          background: `${ex.analysisColor}15`,
                          color: ex.analysisColor,
                          border: `1px solid ${ex.analysisColor}30`,
                        }}>
                          {ex.analysis}
                        </span>
                        <span style={{
                          fontSize: 10, fontWeight: 600, padding: '3px 9px',
                          borderRadius: 20,
                          background: `${DIFFICULTY_COLOR[ex.difficulty]}15`,
                          color: DIFFICULTY_COLOR[ex.difficulty],
                          border: `1px solid ${DIFFICULTY_COLOR[ex.difficulty]}30`,
                        }}>
                          {ex.difficulty}
                        </span>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 style={{
                      margin: '0 0 8px', fontSize: 18, fontWeight: 700,
                      color: C.textPrimary,
                      letterSpacing: '-0.3px',
                    }}>
                      {ex.name}
                    </h3>

                    {/* Description */}
                    <p style={{
                      margin: '0 0 16px', fontSize: 13, lineHeight: 1.6,
                      color: C.textSecondary,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      height: 42,
                    }}>
                      {ex.description}
                    </p>

                    {/* Component chips */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
                      {ex.components.map(c => (
                        <span key={c} style={{
                          fontSize: 11, padding: '3px 9px', borderRadius: 6, fontWeight: 500,
                          backgroundColor: C.bgApp,
                          color: C.textSecondary,
                          border: `1px solid ${C.border}`,
                        }}>
                          {c}
                        </span>
                      ))}
                    </div>

                    {/* CTA row */}
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      borderTop: `1px solid ${C.border}`,
                      paddingTop: 16,
                    }}>
                      <span style={{
                        fontSize: 12, color: C.textMuted, fontWeight: 600,
                        letterSpacing: '0.5px', textTransform: 'uppercase',
                      }}>
                        {ex.category}
                      </span>
                      <div style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        fontSize: 13, fontWeight: 700,
                        color: isHov ? ex.accent : C.textSecondary,
                        transition: 'color 0.2s',
                      }}>
                        Open in Simulator
                        <ChevronRight size={16} style={{
                          transform: isHov ? 'translateX(4px)' : 'none',
                          transition: 'transform 0.2s ease',
                        }} />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ))}
        
        {activeTab === 'community' && (
          <div>
            {/* Publish CTA banner */}
            <div style={{ background: 'linear-gradient(135deg, #10b981, #16a34a)', borderRadius: 12, padding: '20px 24px', marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>Share your circuit with the community</div>
                <div style={{ color: '#d1fae5', fontSize: 13 }}>Build something cool? Publish it for others to learn from.</div>
              </div>
              <a href="/simulator" style={{ background: '#fff', color: '#16a34a', padding: '10px 20px', borderRadius: 8, fontWeight: 700, fontSize: 13, textDecoration: 'none', flexShrink: 0 }}>Open Simulator →</a>
            </div>

            {communityLoading && (
              <div style={{ textAlign: 'center', padding: '48px 0', color: '#9ca3af' }}>Loading community circuits...</div>
            )}
            {communityError && (
              <div style={{ textAlign: 'center', padding: '48px 0', color: '#ef4444' }}>{communityError}</div>
            )}
            {!communityLoading && !communityError && communityFiltered.length === 0 && (
              <div style={{ textAlign: 'center', padding: '64px 0' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🔌</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: C.textPrimary, marginBottom: 8 }}>
                  {communityCircuits.length === 0 ? 'No community circuits yet' : 'No matching community circuits'}
                </div>
                <div style={{ color: C.textSecondary, marginBottom: 24 }}>
                  {communityCircuits.length === 0
                    ? 'Be the first to publish a circuit!'
                    : 'Try clearing your search term or selecting another ECE category.'}
                </div>
                {communityCircuits.length === 0 && (
                  <a href="/simulator" style={{ background: '#16a34a', color: '#fff', padding: '12px 28px', borderRadius: 8, fontWeight: 700, textDecoration: 'none' }}>Build & Publish →</a>
                )}
              </div>
            )}
            {!communityLoading && communityFiltered.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                {communityFiltered.map(circuit => (
                  <div key={circuit.id} style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: C.textPrimary, lineHeight: 1.3 }}>{circuit.name}</div>
                      <span style={{ background: C.primaryLight, color: C.primary, padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, flexShrink: 0 }}>{formatCommunityCategoryLabel(circuit.category)}</span>
                    </div>
                    {circuit.forkedFrom && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#15803d', fontWeight: 600 }}>
                        <GitFork size={12} />
                        <span>
                          {formatForkAttributionLabel(circuit.forkedFrom)}
                          {circuit.forkedFrom.sourceAuthor ? ` by ${circuit.forkedFrom.sourceAuthor}` : ''}
                        </span>
                      </div>
                    )}
                    {circuit.description && (
                      <div style={{ fontSize: 13, color: C.textSecondary, lineHeight: 1.5 }}>{circuit.description}</div>
                    )}
                    <div style={{ display: 'flex', gap: 12, fontSize: 11, color: C.textMuted, marginTop: 'auto' }}>
                      <span>⚡ {circuit.componentCount} components</span>
                      <span>👤 {circuit.authorName}</span>
                      <span>📅 {circuit.createdAt instanceof Date ? circuit.createdAt.toLocaleDateString() : 'Curated'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <a
                        href={`/simulator#circuit=${circuit.circuitData}`}
                        onClick={() => {
                          if (!isSeededCommunityCircuitId(circuit.id)) {
                            void import('../lib/firebase').then(({ incrementViews }) => incrementViews(circuit.id));
                          }
                        }}
                        style={{ flex: 1, display: 'block', textAlign: 'center', background: '#16a34a', color: '#fff', padding: '10px', borderRadius: 8, fontWeight: 600, fontSize: 13, textDecoration: 'none' }}
                      >Open in Simulator →</a>
                      <button
                        type="button"
                        title="Fork circuit to your account"
                        aria-label={`Fork ${circuit.name}`}
                        disabled={forkingId === circuit.id}
                        onClick={() => handleForkClick(circuit)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                          padding: '0 12px',
                          borderRadius: 8,
                          border: `1px solid ${C.border}`,
                          background: isDark ? 'rgba(255,255,255,0.06)' : '#f8fafc',
                          color: C.textPrimary,
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: forkingId === circuit.id ? 'not-allowed' : 'pointer',
                          opacity: forkingId === circuit.id ? 0.6 : 1,
                        }}
                      >
                        <GitFork size={13} />
                        <span>{forkingId === circuit.id ? 'Forking...' : 'Fork'}</span>
                      </button>
                      {user && circuit.authorUid && circuit.authorUid === user.uid && !isSeededCommunityCircuitId(circuit.id) && (
                        <button
                          type="button"
                          title="Delete your published circuit"
                          aria-label={`Delete ${circuit.name}`}
                          disabled={deletingId === circuit.id}
                          onClick={() => void handleDeleteCommunityCircuit(circuit.id, circuit.name)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0 12px',
                            borderRadius: 8,
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            cursor: deletingId === circuit.id ? 'not-allowed' : 'pointer',
                            opacity: deletingId === circuit.id ? 0.6 : 1,
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
      <section style={{ backgroundColor: C.bgApp, borderTop: `1px solid ${C.border}`, padding: '40px 20px 64px', fontFamily: "'Outfit', sans-serif" }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 16px', color: C.textPrimary }}>
            SPICE Circuit Templates — Frequently Asked Questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              {
                question: 'Are all 24+ NodeSim SPICE circuit templates free with no login?',
                answer: 'Yes. Every pre-wired template—including RC/RLC filters, op-amps, 555 timers, BJT/MOSFET stages, bridge rectifiers, and buck converters—runs locally in your browser via @o.z/ngspice-wasm with zero account or part caps.',
              },
              {
                question: 'Can I customize components or export circuits to LTspice and KiCad?',
                answer: 'Yes. After clicking Open in Simulator, you can edit component values, add AC/Transient/Noise/Step probes, import LTspice .asc schematics or .lib models, and export .cir SPICE netlists, KiCad .net netlists, or IEEE PDF lab reports.',
              },
            ].map((faq, idx) => (
              <details key={faq.question} open={idx === 0} style={{ background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
                <summary style={{ padding: '14px 18px', fontWeight: 700, fontSize: 15, cursor: 'pointer', color: C.textPrimary, listStylePosition: 'inside' }}>
                  {faq.question}
                </summary>
                <p style={{ margin: 0, padding: '0 18px 14px', fontSize: 14.5, lineHeight: 1.6, color: C.textSecondary }}>
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    <AuthModal
      isOpen={Boolean(pendingForkCircuit)}
      onClose={() => setPendingForkCircuit(null)}
      onAuthenticated={() => {
        if (pendingForkCircuit) {
          void executeForkToAccount(pendingForkCircuit);
        }
      }}
      title="Sign in to fork circuit"
      subtitle={
        pendingForkCircuit
          ? `Fork "${pendingForkCircuit.name}" into your account with creator attribution.`
          : 'Sign in to save a remixed copy under your account.'
      }
    />
    </>
  );
}

// Trigger HMR 1
