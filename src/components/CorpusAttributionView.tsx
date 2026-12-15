import React from 'react';
import { ExternalLink, Scale, Database, ShieldCheck } from 'lucide-react';

export const CorpusAttributionView: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <div>
        <p className="text-xs font-medium text-emerald-800">
          Data Provenance, Quality &amp; Open Licensing
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-slate-900 mt-2 text-balance">
          Sources, Attribution &amp; ODbL 1.0 Licence
        </h1>
        <p className="text-slate-600 mt-3 leading-relaxed">
          Turas Focal separates third-party frequency corpus records from teacher-created
          educational enrichments so provenance, verification status, and licensing
          obligations remain transparent.
        </p>
      </div>

      {/* Primary Corpus Attribution */}
      <section className="bg-white border border-slate-200 rounded-2xl p-7 space-y-4">
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Primary Frequency Database: michmech/irish-word-frequency
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              The underlying vocabulary index is imported from{' '}
              <strong>Liosta Minicíochta Focal Gaeilge | Irish Word Frequency List</strong>,
              compiled by <strong>Michal Boleslav Měchura (michmech)</strong> from the New
              Corpus for Ireland (approximately 6,450 cleaned Irish lemmas).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
          <div>
            <p className="text-xs text-slate-500">Preserved Original Columns</p>
            <ul className="mt-1.5 space-y-1 text-slate-700 text-xs">
              <li>1. Frequency rank (corpus order)</li>
              <li>2. Irish lemma (headword form)</li>
              <li>3. Corpus frequency (total occurrences)</li>
              <li>4. Average window size (dispersion metric)</li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Original Repository &amp; Documentation</p>
            <div className="flex flex-col gap-1.5">
              <a
                href="https://github.com/michmech/irish-word-frequency"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline"
              >
                <span>github.com/michmech/irish-word-frequency</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="http://www.lexiconista.com/datasets/frequency-ga/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:underline"
              >
                <span>lexiconista.com/datasets/frequency-ga</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ODbL 1.0 Licence Details */}
      <section className="bg-white border border-slate-200 rounded-2xl p-7 space-y-4">
        <div className="flex items-start gap-3">
          <Scale className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Open Database License (ODbL) 1.0
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              The source frequency database is made available under the{' '}
              <a
                href="https://opendatacommons.org/licenses/odbl/1-0/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 font-medium underline"
              >
                Open Database License (ODbL) 1.0
              </a>
              .
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-slate-100 text-sm text-slate-700">
          <div>
            <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wide">
              Attribution &amp; Share-Alike
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              If you publicly redistribute the imported frequency database or a derivative
              database based on it, you must attribute <strong>Michal Boleslav Měchura</strong>{' '}
              and offer the adapted database under the same ODbL 1.0 licence without
              additional technical restrictions.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-xs uppercase tracking-wide">
              Separation of Teacher &amp; Third-Party Content
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Every record carries an explicit <code>source</code>,{' '}
              <code>isCustom</code> flag, and <code>verificationStatus</code> so that the
              ODbL frequency columns remain cleanly distinguishable from teacher-authored
              translations, example sentences, topic classifications, and AI-assisted
              suggestions.
            </p>
          </div>
        </div>
      </section>

      {/* Verification & Educational Safeguards */}
      <section className="bg-white border border-slate-200 rounded-2xl p-7 space-y-3">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Editorial Verification Safeguards
            </h2>
            <ul className="mt-2 space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>
                <strong>No silent invention:</strong> Unenriched corpus lemmas remain marked{' '}
                <em>Requires Verification</em> until reviewed.
              </li>
              <li>
                <strong>AI suggestions stay unverified:</strong> Optional Gemini enrichment
                suggestions are tagged <em>AI Unverified</em> and never overwrite verified
                teacher entries or enter student gameplay until approved by a teacher.
              </li>
              <li>
                <strong>Frequency vs. suitability:</strong> Corpus rank informs pacing, while
                first-year suitability is tracked independently by the teacher.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
