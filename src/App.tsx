import { useState } from 'react';
import { AdventureGame } from './components/AdventureGame.tsx';
import { TeacherDashboard } from './components/TeacherDashboard.tsx';
import { CorpusAttributionView } from './components/CorpusAttributionView.tsx';

type AppView = 'adventure' | 'teacher' | 'licence';

export default function App() {
  const [view, setView] = useState<AppView>('adventure');
  const [poolVersion, setPoolVersion] = useState(0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F7] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('adventure')}
            className="font-display text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-emerald-800 transition-colors"
          >
            Turas Focal
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setView('adventure')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'adventure'
                  ? 'border-emerald-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Adventure
            </button>
            <button
              type="button"
              onClick={() => setView('teacher')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'teacher'
                  ? 'border-emerald-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Teacher Studio
            </button>
            <button
              type="button"
              onClick={() => setView('licence')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'licence'
                  ? 'border-emerald-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Corpus &amp; Licence
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="hidden sm:flex items-center shrink-0">
            {view === 'adventure' ? (
              <button
                type="button"
                onClick={() => setView('teacher')}
                className="px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                Manage Vocabulary
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView('adventure')}
                className="px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                Play Adventure
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {view === 'adventure' && (
          <AdventureGame
            key={poolVersion}
            onOpenTeacherStudio={() => setView('teacher')}
          />
        )}
        {view === 'teacher' && (
          <TeacherDashboard onDatabaseChanged={() => setPoolVersion((v) => v + 1)} />
        )}
        {view === 'licence' && <CorpusAttributionView />}
      </main>

      <footer className="bg-white border-t border-slate-200 py-5 px-6 mt-12">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Irish lemma frequency data by{' '}
            <a
              href="https://github.com/michmech/irish-word-frequency"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-700 underline hover:text-emerald-800"
            >
              Michal Boleslav Měchura (michmech)
            </a>{' '}
            under{' '}
            <a
              href="https://opendatacommons.org/licenses/odbl/1-0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-700 underline hover:text-emerald-800"
            >
              ODbL 1.0
            </a>
            .
          </span>
          <button
            type="button"
            onClick={() => setView('licence')}
            className="text-slate-600 hover:text-slate-900 underline"
          >
            Attribution &amp; Data Quality
          </button>
        </div>
      </footer>
    </div>
  );
}
