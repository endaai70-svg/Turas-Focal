import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileUp,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  TeacherSettings,
  VerificationStatus,
  VocabularyRecord,
  VocabularyStats,
} from '../types/vocabulary.ts';
import { WordEditModal } from './WordEditModal.tsx';

interface TeacherDashboardProps {
  onDatabaseChanged: () => void;
}

function StatusLabel({
  status,
  approved,
}: {
  status: VerificationStatus;
  approved: boolean;
}) {
  if (status === 'verified' && approved) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Verified &amp; Approved</span>
      </span>
    );
  }
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Verified (Paused)</span>
      </span>
    );
  }
  if (status === 'ai_unverified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>AI Unverified</span>
      </span>
    );
  }
  if (status === 'excluded') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
        <Ban className="w-3.5 h-3.5 shrink-0" />
        <span>Excluded</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>Needs Verification</span>
    </span>
  );
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  onDatabaseChanged,
}) => {
  const [items, setItems] = useState<VocabularyRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 40;
  const [stats, setStats] = useState<VocabularyStats | null>(null);
  const [settings, setSettings] = useState<TeacherSettings | null>(null);
  const [lastImportError, setLastImportError] = useState<string | null>(null);

  // Query filters
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [suitabilityFilter, setSuitabilityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [taughtFilter, setTaughtFilter] = useState('all');
  const [rankMin, setRankMin] = useState('');
  const [rankMax, setRankMax] = useState('');
  const [sortBy, setSortBy] = useState('rank_asc');

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null,
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals & drawers
  const [editingRecord, setEditingRecord] = useState<VocabularyRecord | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [customImportOpen, setCustomImportOpen] = useState(false);
  const [customImportText, setCustomImportText] = useState('');
  const [newTopicName, setNewTopicName] = useState('');

  // AI Enrichment panel state
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('An Scoil');
  const [aiRankMin, setAiRankMin] = useState('1');
  const [aiRankMax, setAiRankMax] = useState('1500');
  const [aiCount, setAiCount] = useState('8');
  const [aiRunning, setAiRunning] = useState(false);
  const [aiResults, setAiResults] = useState<VocabularyRecord[]>([]);

  const [syncingGithub, setSyncingGithub] = useState(false);
  const freqFileRef = useRef<HTMLInputElement | null>(null);

  const fetchVocabulary = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        search,
        topic: topicFilter,
        difficulty: difficultyFilter,
        suitability: suitabilityFilter,
        status: statusFilter,
        alreadyTaught: taughtFilter,
        sortBy,
        page: String(page),
        pageSize: String(pageSize),
      });
      if (rankMin.trim()) qs.set('rankMin', rankMin.trim());
      if (rankMax.trim()) qs.set('rankMax', rankMax.trim());

      const res = await fetch(`/api/vocab?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load vocabulary');

      setItems(data.items || []);
      setTotal(data.total || 0);
      setStats(data.stats || null);
      setSettings(data.settings || null);
      setLastImportError(data.lastImportError || null);
      if (data.settings?.topics?.length && !data.settings.topics.includes(aiTopic)) {
        setAiTopic(data.settings.topics[0]);
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load vocabulary.',
      });
    } finally {
      setLoading(false);
    }
  }, [
    search,
    topicFilter,
    difficultyFilter,
    suitabilityFilter,
    statusFilter,
    taughtFilter,
    rankMin,
    rankMax,
    sortBy,
    page,
    aiTopic,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVocabulary();
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchVocabulary]);

  const handleToggleTopicCheckbox = async (topicName: string) => {
    if (!settings) return;
    const exists = settings.selectedTopics.includes(topicName);
    const nextSelected = exists
      ? settings.selectedTopics.filter((t) => t !== topicName)
      : [...settings.selectedTopics, topicName];

    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectedTopics: nextSelected }),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      setStats(data.stats);
      onDatabaseChanged();
    }
  };

  const handleToggleOverride = async () => {
    if (!settings) return;
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        overrideTopicRestriction: !settings.overrideTopicRestriction,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      setStats(data.stats);
      onDatabaseChanged();
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    const res = await fetch('/api/topics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newTopicName.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      setSettings(data.settings);
      setStats(data.stats);
      setAiTopic(newTopicName.trim());
      setNewTopicName('');
      setNotice({ type: 'ok', text: `Created and enabled topic "${newTopicName.trim()}".` });
      onDatabaseChanged();
    } else {
      setNotice({ type: 'error', text: data.error || 'Could not create topic.' });
    }
  };

  const handleSyncGithub = async () => {
    setSyncingGithub(true);
    setNotice(null);
    try {
      const res = await fetch('/api/vocab/import-github', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'GitHub sync failed.');
      setNotice({
        type: 'ok',
        text: `Imported ${data.importedCount.toLocaleString()} corpus lemmas from GitHub (preserving existing teacher enrichments).`,
      });
      await fetchVocabulary();
      onDatabaseChanged();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'GitHub sync failed.',
      });
    } finally {
      setSyncingGithub(false);
    }
  };

  const handleFrequencyFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice(null);
    try {
      const text = await file.text();
      const res = await fetch('/api/vocab/upload-frequency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse uploaded frequency.txt.');
      setNotice({
        type: 'ok',
        text: `Uploaded ${data.importedCount.toLocaleString()} corpus lemmas from "${file.name}".`,
      });
      await fetchVocabulary();
      onDatabaseChanged();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Upload failed.',
      });
    } finally {
      if (freqFileRef.current) freqFileRef.current.value = '';
    }
  };

  const handleCustomImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customImportText.trim()) return;
    try {
      const res = await fetch('/api/vocab/import-custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: customImportText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Custom import failed.');
      setNotice({
        type: 'ok',
        text: `Imported ${data.addedOrUpdated} custom vocabulary entries.`,
      });
      setCustomImportText('');
      setCustomImportOpen(false);
      await fetchVocabulary();
      onDatabaseChanged();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Import failed.',
      });
    }
  };

  const handleSaveWord = async (
    payload: Partial<VocabularyRecord>,
    isCreate: boolean,
  ) => {
    const url = isCreate ? '/api/vocab' : `/api/vocab/${editingRecord?.id}`;
    const method = isCreate ? 'POST' : 'PATCH';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save word.');

    setNotice({
      type: 'ok',
      text: isCreate
        ? `Added "${data.record.irishWord}".`
        : `Updated "${data.record.irishWord}".`,
    });
    setAiResults((prev) => prev.map((r) => (r.id === data.record.id ? data.record : r)));
    await fetchVocabulary();
    onDatabaseChanged();
  };

  const handleQuickUpdate = async (
    record: VocabularyRecord,
    patch: Partial<VocabularyRecord>,
  ) => {
    const res = await fetch(`/api/vocab/${record.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ type: 'error', text: data.error || 'Update failed.' });
      return;
    }
    setItems((prev) => prev.map((r) => (r.id === record.id ? data.record : r)));
    setAiResults((prev) => prev.map((r) => (r.id === record.id ? data.record : r)));
    setStats(data.stats);
    onDatabaseChanged();
  };

  const handleBulkAction = async (
    action: 'approve' | 'exclude' | 'mark_taught' | 'unmark_taught',
  ) => {
    if (selectedIds.length === 0) return;
    const res = await fetch('/api/vocab/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: selectedIds, action }),
    });
    const data = await res.json();
    if (res.ok) {
      setNotice({
        type: 'ok',
        text: `Updated ${data.changed} selected record(s).`,
      });
      setSelectedIds([]);
      await fetchVocabulary();
      onDatabaseChanged();
    } else {
      setNotice({ type: 'error', text: data.error || 'Bulk update failed.' });
    }
  };

  const handleRunAiEnrich = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiRunning(true);
    setNotice(null);
    try {
      const selectedUnverified = items
        .filter(
          (r) =>
            selectedIds.includes(r.id) &&
            r.verificationStatus !== 'verified' &&
            !r.teacherApproved,
        )
        .map((r) => r.id);

      const res = await fetch('/api/ai/enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: aiTopic,
          rankMin: Number(aiRankMin) || 1,
          rankMax: Number(aiRankMax) || 1500,
          count: Number(aiCount) || 8,
          wordIds: selectedUnverified.length > 0 ? selectedUnverified : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI enrichment failed.');
      setAiResults(data.records || []);
      setNotice({
        type: 'ok',
        text: `Generated ${data.suggestedCount} unverified AI suggestion(s) for "${aiTopic}". Review and approve before they appear in student games.`,
      });
      await fetchVocabulary();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'AI enrichment failed.',
      });
    } finally {
      setAiRunning(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const allVisibleSelected =
    items.length > 0 && items.every((r) => selectedIds.includes(r.id));

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-6">
      {/* Header & Dataset Action Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-emerald-800">
            Administrator &amp; Curriculum Workspace
          </p>
          <h1 className="font-display text-3xl font-semibold text-slate-900 mt-1">
            Vocabulary Corpus Studio
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Manage the imported Irish Word Frequency corpus, enrich translations and
            first-year suitability, and control which verified topics appear in student
            adventures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleSyncGithub}
            disabled={syncingGithub}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingGithub ? 'animate-spin' : ''}`} />
            <span>{syncingGithub ? 'Syncing...' : 'Sync GitHub frequency.txt'}</span>
          </button>

          <input
            ref={freqFileRef}
            type="file"
            accept=".txt,.tsv,text/plain"
            onChange={handleFrequencyFileUpload}
            className="hidden"
          />
          <button
            onClick={() => freqFileRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload frequency.txt</span>
          </button>

          <button
            onClick={() => setCustomImportOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Import Vocabulary</span>
          </button>

          <a
            href="/api/vocab/export"
            className="inline-flex items-center gap-2 px-3.5 py-2 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export ODbL JSON</span>
          </a>

          <button
            onClick={() => setAiPanelOpen((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              aiPanelOpen
                ? 'bg-amber-700 text-white hover:bg-amber-800'
                : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Enrichment Assistant</span>
          </button>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Word</span>
          </button>
        </div>
      </div>

      {/* Notices & GitHub fallback prompt */}
      {lastImportError && stats?.corpusRecords === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-amber-950">
            <p className="font-semibold">
              Direct GitHub retrieval of frequency.txt was unavailable ({lastImportError}).
            </p>
            <p className="text-xs text-amber-800 mt-1">
              Download <code>frequency.txt</code> from{' '}
              <a
                href="https://github.com/michmech/irish-word-frequency"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium"
              >
                michmech/irish-word-frequency
              </a>{' '}
              and upload it manually using &ldquo;Upload frequency.txt&rdquo;.
            </p>
          </div>
          <button
            onClick={() => freqFileRef.current?.click()}
            className="px-4 py-2 bg-amber-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
          >
            Upload frequency.txt
          </button>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-4 text-sm ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
        >
          <span>{notice.text}</span>
          <button
            onClick={() => setNotice(null)}
            className="p-1 opacity-70 hover:opacity-100"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Compact Metric Row (Tabular Numerals) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Imported Corpus</p>
          <p className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {stats?.corpusRecords.toLocaleString() || '0'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            + {stats?.customRecords || 0} teacher custom
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Active Game Pool</p>
          <p className="font-mono-tabular text-2xl font-semibold text-emerald-800 mt-1">
            {stats?.activeGamePoolCount.toLocaleString() || '0'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {settings?.overrideTopicRestriction ? 'Override enabled' : 'Selected topics only'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Verified &amp; Approved</p>
          <p className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {stats?.approvedCount.toLocaleString() || '0'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {stats?.alreadyTaughtCount || 0} marked taught
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">AI Unverified Queue</p>
          <p className="font-mono-tabular text-2xl font-semibold text-amber-800 mt-1">
            {stats?.aiUnverifiedCount.toLocaleString() || '0'}
          </p>
          <button
            onClick={() => {
              setStatusFilter('ai_unverified');
              setPage(1);
            }}
            className="text-[11px] text-amber-800 underline mt-0.5"
          >
            Review AI suggestions
          </button>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Requires Verification</p>
          <p className="font-mono-tabular text-2xl font-semibold text-slate-700 mt-1">
            {stats?.requiresVerificationCount.toLocaleString() || '0'}
          </p>
          <button
            onClick={() => {
              setStatusFilter('requires_verification');
              setPage(1);
            }}
            className="text-[11px] text-slate-600 underline mt-0.5"
          >
            Browse unenriched
          </button>
        </div>
      </div>

      {/* Class Topics & Gameplay Scope Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Topics Covered in Class (Student Gameplay Filter)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Only verified, teacher-approved words belonging to checked topics appear in
              normal student gameplay.
            </p>
          </div>

          <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 shrink-0">
            <input
              type="checkbox"
              checked={Boolean(settings?.overrideTopicRestriction)}
              onChange={handleToggleOverride}
              className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>
              Override topic restriction (introduce new approved vocabulary across all topics)
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
            {settings?.topics.map((t) => {
              const checked = settings.selectedTopics.includes(t);
              return (
                <label
                  key={t}
                  className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleTopicCheckbox(t)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span>{t}</span>
                </label>
              );
            })}
          </div>

          <form onSubmit={handleCreateTopic} className="flex items-center gap-2">
            <input
              type="text"
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              placeholder="New topic name..."
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs w-44"
            />
            <button
              type="submit"
              disabled={!newTopicName.trim()}
              className="px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
            >
              Create Topic
            </button>
          </form>
        </div>
      </section>

      {/* AI-Assisted Enrichment Panel */}
      {aiPanelOpen && (
        <section className="bg-white border border-amber-300 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                AI-Assisted Vocabulary Enrichment
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-3xl">
                Select a topic and frequency range to generate suggested translations,
                grammatical classifications, and example sentences for unenriched imported
                lemmas. Verified teacher records are never overwritten, and all AI outputs
                remain marked <strong>AI Unverified</strong> until you approve them.
              </p>
            </div>
            <button
              onClick={() => setAiPanelOpen(false)}
              className="p-1.5 text-slate-500 hover:text-slate-900"
              aria-label="Close AI assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handleRunAiEnrich}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Topic
              </label>
              <select
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {(settings?.topics || []).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Min Rank
              </label>
              <input
                type="number"
                min={1}
                value={aiRankMin}
                onChange={(e) => setAiRankMin(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Max Rank
              </label>
              <input
                type="number"
                min={1}
                value={aiRankMax}
                onChange={(e) => setAiRankMax(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Suggestions (Max 15)
              </label>
              <select
                value={aiCount}
                onChange={(e) => setAiCount(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="5">Up to 5 words</option>
                <option value="8">Up to 8 words</option>
                <option value="12">Up to 12 words</option>
                <option value="15">Up to 15 words</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={aiRunning}
              className="px-4 py-2 bg-amber-700 text-white text-sm font-semibold rounded-lg hover:bg-amber-800 disabled:opacity-50 whitespace-nowrap"
            >
              {aiRunning
                ? 'Generating Suggestions...'
                : selectedIds.length > 0
                  ? `Enrich Selected (${selectedIds.length})`
                  : 'Suggest Unverified Words'}
            </button>
          </form>

          {aiResults.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs font-semibold text-slate-700">
                Latest AI Suggestions ({aiResults.length}) — Review before approving:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {aiResults.map((rec) => (
                  <div
                    key={rec.id}
                    className="border border-amber-200 bg-amber-50/40 rounded-lg p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {rec.irishWord}{' '}
                          <span className="font-normal text-slate-600">
                            — {rec.englishTranslation}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-xs text-slate-500">
                          #{rec.frequencyRank}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {rec.topic} · {rec.wordType} · {rec.difficultyLevel} ·{' '}
                        {rec.firstYearSuitable ? '1st-Yr Suitable' : 'Not 1st-Yr'}
                      </p>
                      {rec.exampleSentence && (
                        <p className="text-xs text-slate-700 mt-2">
                          &ldquo;{rec.exampleSentence}&rdquo; ({rec.exampleTranslation})
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/70">
                      <StatusLabel
                        status={rec.verificationStatus}
                        approved={rec.teacherApproved}
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingRecord(rec)}
                          className="px-2.5 py-1 border border-slate-300 bg-white text-xs font-medium text-slate-700 rounded hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        {rec.verificationStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickUpdate(rec, {
                                verificationStatus: 'verified',
                                teacherApproved: true,
                                source: 'Gemini AI Suggestion (Teacher Verified)',
                              })
                            }
                            className="px-2.5 py-1 bg-emerald-700 text-white text-xs font-medium rounded hover:bg-emerald-800"
                          >
                            Verify &amp; Approve
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Import Additional Vocabulary Drawer */}
      {customImportOpen && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Import Additional Vocabulary (TSV or CSV)
              </h3>
              <p className="text-xs text-slate-500">
                Columns: irishWord, englishTranslation, topic, difficulty, wordType,
                exampleSentence, exampleTranslation
              </p>
            </div>
            <button
              onClick={() => setCustomImportOpen(false)}
              className="p-1.5 text-slate-500 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleCustomImportSubmit} className="space-y-3">
            <textarea
              rows={4}
              value={customImportText}
              onChange={(e) => setCustomImportText(e.target.value)}
              placeholder={`cóipleabhar\tcopybook\tAn Scoil\tbeginner\tnoun\tTá mo chóipleabhar ar an mbord.\tMy copybook is on the table.`}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono-tabular"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustomImportOpen(false)}
                className="px-3.5 py-1.5 border border-slate-300 text-xs font-medium rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!customImportText.trim()}
                className="px-4 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-40"
              >
                Import Rows
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Multi-Faceted Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search all 6,450+ lemmas, translations, topics..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by verification status"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="verified">Verified</option>
              <option value="ai_unverified">AI Unverified</option>
              <option value="requires_verification">Requires Verification</option>
              <option value="excluded">Excluded</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={topicFilter}
              onChange={(e) => {
                setTopicFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by topic"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="all">All Topics</option>
              <option value="unassigned">Unassigned Topic</option>
              {(settings?.topics || []).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by difficulty"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="all">All Difficulties</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={suitabilityFilter}
              onChange={(e) => {
                setSuitabilityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by first-year suitability"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="all">1st-Yr Suitability</option>
              <option value="suitable">1st-Year Suitable</option>
              <option value="unsuitable">Not 1st-Year</option>
              <option value="unassessed">Unassessed</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-500 font-medium">Frequency Rank:</span>
            <input
              type="number"
              min={1}
              placeholder="Min"
              value={rankMin}
              onChange={(e) => {
                setRankMin(e.target.value);
                setPage(1);
              }}
              className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono-tabular"
            />
            <span className="text-slate-400">to</span>
            <input
              type="number"
              min={1}
              placeholder="Max"
              value={rankMax}
              onChange={(e) => {
                setRankMax(e.target.value);
                setPage(1);
              }}
              className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono-tabular"
            />
            <button
              type="button"
              onClick={() => {
                setRankMin('1');
                setRankMax('500');
                setPage(1);
              }}
              className="px-2.5 py-1 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700"
            >
              Top 500
            </button>
            <button
              type="button"
              onClick={() => {
                setRankMin('1');
                setRankMax('1500');
                setPage(1);
              }}
              className="px-2.5 py-1 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700"
            >
              Top 1,500
            </button>
            <select
              value={taughtFilter}
              onChange={(e) => {
                setTaughtFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Taught: All</option>
              <option value="taught">Already Taught</option>
              <option value="untaught">Not Yet Taught</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="rank_asc">Sort: Rank (Most Frequent)</option>
              <option value="rank_desc">Sort: Rank (Least Frequent)</option>
              <option value="corpus_desc">Sort: Corpus Frequency</option>
              <option value="alpha_asc">Sort: Alphabetical</option>
              <option value="updated_desc">Sort: Recently Edited</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearch('');
              setTopicFilter('all');
              setDifficultyFilter('all');
              setSuitabilityFilter('all');
              setStatusFilter('all');
              setTaughtFilter('all');
              setRankMin('');
              setRankMax('');
              setSortBy('rank_asc');
              setPage(1);
            }}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Reset Filters
          </button>
        </div>

        {/* Bulk Selection Toolbar */}
        {selectedIds.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-700 font-mono-tabular">
              {selectedIds.length} word(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleBulkAction('approve')}
                className="px-3 py-1 bg-emerald-700 text-white text-xs font-medium rounded hover:bg-emerald-800"
              >
                Approve Selected
              </button>
              <button
                onClick={() => handleBulkAction('mark_taught')}
                className="px-3 py-1 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded hover:bg-slate-50"
              >
                Mark Taught
              </button>
              <button
                onClick={() => handleBulkAction('unmark_taught')}
                className="px-3 py-1 border border-slate-300 bg-white text-slate-700 text-xs font-medium rounded hover:bg-slate-50"
              >
                Unmark Taught
              </button>
              <button
                onClick={() => handleBulkAction('exclude')}
                className="px-3 py-1 border border-red-300 bg-white text-red-700 text-xs font-medium rounded hover:bg-red-50"
              >
                Exclude
              </button>
            </div>
          </div>
        )}
      </section>

      {/* High-Density Corpus Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 pl-4 pr-2 w-9">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(items.map((r) => r.id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                    aria-label="Select all visible rows"
                    className="w-4 h-4 rounded border-slate-300 text-emerald-700"
                  />
                </th>
                <th className="py-3 px-3 text-right">Rank</th>
                <th className="py-3 px-3">Irish Lemma</th>
                <th className="py-3 px-3 text-right">Corpus Freq</th>
                <th className="py-3 px-3 text-right">Window</th>
                <th className="py-3 px-3">English Translation</th>
                <th className="py-3 px-3">Topic</th>
                <th className="py-3 px-3">Type · Level</th>
                <th className="py-3 px-3">1st Yr</th>
                <th className="py-3 px-3 text-center">Taught</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading && items.length === 0 ? (
                Array.from({ length: 8 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td colSpan={12} className="py-3 px-4">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-500 text-sm">
                    No vocabulary records match your current filters.
                  </td>
                </tr>
              ) : (
                items.map((rec) => {
                  const isChecked = selectedIds.includes(rec.id);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIds((prev) => [...prev, rec.id]);
                            } else {
                              setSelectedIds((prev) => prev.filter((id) => id !== rec.id));
                            }
                          }}
                          aria-label={`Select ${rec.irishWord}`}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-700"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-xs text-slate-600">
                        {rec.frequencyRank ? `#${rec.frequencyRank}` : 'Custom'}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {rec.irishWord}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-xs text-slate-600">
                        {rec.corpusFrequency !== null
                          ? rec.corpusFrequency.toLocaleString()
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-xs text-slate-500">
                        {rec.averageWindowSize !== null
                          ? rec.averageWindowSize.toLocaleString()
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 max-w-[200px] truncate">
                        {rec.englishTranslation || (
                          <span className="text-slate-400 italic">Not yet translated</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {rec.topic || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap capitalize">
                        {rec.wordType !== 'unverified' ? rec.wordType : '—'} ·{' '}
                        {rec.difficultyLevel !== 'unassigned' ? rec.difficultyLevel : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {rec.firstYearSuitable === true
                          ? 'Yes'
                          : rec.firstYearSuitable === false
                            ? 'No'
                            : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={rec.alreadyTaught}
                          onChange={(e) =>
                            handleQuickUpdate(rec, { alreadyTaught: e.target.checked })
                          }
                          aria-label={`Mark ${rec.irishWord} as already taught`}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-700 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusLabel
                          status={rec.verificationStatus}
                          approved={rec.teacherApproved}
                        />
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {rec.englishTranslation && !rec.teacherApproved && (
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickUpdate(rec, {
                                  verificationStatus: 'verified',
                                  teacherApproved: true,
                                  source: rec.source.includes('Gemini AI')
                                    ? 'Gemini AI Suggestion (Teacher Verified)'
                                    : rec.source,
                                })
                              }
                              title="Verify and approve for gameplay"
                              className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-700 text-white text-xs font-medium rounded hover:bg-emerald-800"
                            >
                              <Check className="w-3 h-3" />
                              <span>Approve</span>
                            </button>
                          )}
                          {rec.verificationStatus !== 'excluded' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickUpdate(rec, {
                                  verificationStatus: 'excluded',
                                  teacherApproved: false,
                                })
                              }
                              title="Exclude word"
                              className="px-2 py-1 border border-slate-200 text-slate-600 text-xs rounded hover:bg-red-50 hover:text-red-700"
                            >
                              Exclude
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingRecord(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 text-slate-700 text-xs font-medium rounded hover:bg-slate-100"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <span className="font-mono-tabular">
            Showing {(page - 1) * pageSize + (items.length > 0 ? 1 : 0)}–
            {(page - 1) * pageSize + items.length} of {total.toLocaleString()} matching
            records
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 border border-slate-300 bg-white rounded-md font-medium disabled:opacity-40 hover:bg-slate-50"
            >
              Previous
            </button>
            <span className="font-mono-tabular px-2">
              Page {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 border border-slate-300 bg-white rounded-md font-medium disabled:opacity-40 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {editingRecord && (
        <WordEditModal
          mode="edit"
          record={editingRecord}
          topics={settings?.topics || []}
          onClose={() => setEditingRecord(null)}
          onSave={handleSaveWord}
        />
      )}

      {createModalOpen && (
        <WordEditModal
          mode="create"
          topics={settings?.topics || []}
          onClose={() => setCreateModalOpen(false)}
          onSave={handleSaveWord}
        />
      )}
    </div>
  );
};
