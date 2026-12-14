import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  FileUp,
  GitCompare,
  Loader2,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { EXCHANGES, getCategoryLabel, getExchangeById } from '../data/exchanges';
import { buildAdminDocumentContextBundle } from '../engine/aiContextBuilder';
import {
  addSourceToRegistry,
  applyFieldVerificationReview,
  getTodayIsoDate,
} from '../engine/verificationEngine';
import { aiClient, AiServiceError } from '../services/ai/aiClient';
import type {
  AiConflictAnalysisResult,
  AiConflictDetectionItem,
  AiDocumentAnalysisResult,
  AiExtractedCandidate,
} from '../types/ai';
import type { PersistedVerificationDataset } from '../types/verification';
import { AiBadgeNotice } from './AiBadgeNotice';

interface AdminAiDocAnalyzerProps {
  dataset: PersistedVerificationDataset;
  isDevAdminUnlocked: boolean;
  onUpdateDataset: (next: PersistedVerificationDataset) => void;
  onNotify: (banner: { type: 'error' | 'success'; text: string }) => void;
}

export function AdminAiDocAnalyzer({
  dataset,
  isDevAdminUnlocked,
  onUpdateDataset,
  onNotify,
}: AdminAiDocAnalyzerProps) {
  const [exchangeId, setExchangeId] = useState<string>(EXCHANGES[0].id);
  const [documentName, setDocumentName] = useState<string>('');
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [pastedText, setPastedText] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [fileBase64, setFileBase64] = useState<string | undefined>(undefined);
  const [fileMimeType, setFileMimeType] = useState<string | undefined>(undefined);

  const [analyzingDoc, setAnalyzingDoc] = useState(false);
  const [detectingConflicts, setDetectingConflicts] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [analysisResult, setAnalysisResult] = useState<AiDocumentAnalysisResult | null>(null);
  const [conflictResult, setConflictResult] = useState<AiConflictAnalysisResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedExchange = getExchangeById(exchangeId) ?? EXCHANGES[0];
  const todayIso = getTodayIsoDate();

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);

    if (file.size > 4_500_000) {
      setErrorMsg('Uploaded document exceeds the 4.5 MB maximum file size.');
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    setUploadedFileName(file.name);
    if (!documentName.trim()) {
      setDocumentName(file.name);
    }

    if (isPdf) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result ?? '');
        const commaIdx = result.indexOf(',');
        const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
        setFileBase64(base64);
        setFileMimeType('application/pdf');
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result ?? '');
        setPastedText(text.slice(0, 45000));
        setFileBase64(undefined);
        setFileMimeType(undefined);
      };
      reader.readAsText(file);
    }
  };

  const handleClearUpload = () => {
    setUploadedFileName(null);
    setFileBase64(undefined);
    setFileMimeType(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRunDocumentAnalysis = async () => {
    if (analyzingDoc) return;
    setErrorMsg(null);
    setAnalyzingDoc(true);
    try {
      const contextBundle = buildAdminDocumentContextBundle({
        exchangeId: selectedExchange.id,
        dataset,
        taskKind: 'analyze-document',
      });

      const res = await aiClient.analyzeDocument({
        exchangeId: selectedExchange.id,
        exchangeName: selectedExchange.name,
        documentName: documentName.trim() || uploadedFileName || 'Administrator Source Text',
        textContent: pastedText.trim() || undefined,
        fileBase64,
        fileMimeType,
        contextBundle,
      });
      setAnalysisResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof AiServiceError
          ? err.message
          : 'Document analysis failed. Verify file format and server connectivity.'
      );
    } finally {
      setAnalyzingDoc(false);
    }
  };

  const handleRunConflictCheck = async () => {
    if (detectingConflicts) return;
    if (!pastedText.trim()) {
      setErrorMsg(
        'Paste or load text evidence into the source box above to run Conflict & Change Detection.'
      );
      return;
    }
    setErrorMsg(null);
    setDetectingConflicts(true);
    try {
      const contextBundle = buildAdminDocumentContextBundle({
        exchangeId: selectedExchange.id,
        dataset,
        taskKind: 'detect-conflicts',
      });

      const res = await aiClient.detectConflicts({
        exchangeId: selectedExchange.id,
        exchangeName: selectedExchange.name,
        newEvidenceText: pastedText,
        sourceTitle: documentName.trim() || uploadedFileName || 'Submitted Evidence',
        contextBundle,
      });
      setConflictResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof AiServiceError
          ? err.message
          : 'Conflict detection failed.'
      );
    } finally {
      setDetectingConflicts(false);
    }
  };

  const ensureSourceIdForCandidate = (
    currentDs: PersistedVerificationDataset
  ): { nextDs: PersistedVerificationDataset; sourceId: string | null } => {
    if (!sourceUrl.trim()) {
      return { nextDs: currentDs, sourceId: null };
    }
    const existing = currentDs.sources.find(
      (s) =>
        s.url.trim().toLowerCase() === sourceUrl.trim().toLowerCase() &&
        s.relatedExchangeIds.includes(selectedExchange.id)
    );
    if (existing) {
      return { nextDs: currentDs, sourceId: existing.sourceId };
    }

    const addRes = addSourceToRegistry(currentDs, {
      title: documentName.trim() || uploadedFileName || 'AI Analyzed Source Document',
      publisher: selectedExchange.name,
      category: 'Official exchange documentation',
      url: sourceUrl.trim(),
      publicationDate: null,
      dateAccessed: todayIso,
      reliability: 'Pending Assessment',
      relatedExchangeIds: [selectedExchange.id],
      relatedAttributeKeys: [],
      notes: 'Registered during administrator review of AI documentation analysis.',
      reviewer: currentDs.adminSession.reviewerName,
      status: 'Pending Review',
    });
    if (!addRes.ok) {
      return { nextDs: currentDs, sourceId: null };
    }
    return { nextDs: addRes.dataset, sourceId: addRes.createdSource.sourceId };
  };

  const handleCandidateAction = (
    cand: AiExtractedCandidate,
    decision: NonNullable<AiExtractedCandidate['reviewDecision']>
  ) => {
    if (!analysisResult) return;
    if (!isDevAdminUnlocked && decision !== 'rejected') {
      onNotify({
        type: 'error',
        text: 'Enable Dev Admin Mode at the top of the console before committing candidate records.',
      });
      return;
    }

    if (decision === 'accepted-user-submitted' || decision === 'sent-for-verification') {
      const existingField = (dataset.venueFields[selectedExchange.id] ?? []).find(
        (f) => f.attributeKey === cand.attributeKey
      );
      if (!existingField) {
        onNotify({
          type: 'error',
          text: `Attribute key "${cand.attributeKey}" does not exist on ${selectedExchange.name}. Add a custom field in Venues & Fields first.`,
        });
        return;
      }

      const { nextDs, sourceId } = ensureSourceIdForCandidate(dataset);
      const targetStatus =
        decision === 'accepted-user-submitted' ? 'User Submitted' : 'Under Review';

      const applyRes = applyFieldVerificationReview(
        nextDs,
        {
          exchangeId: selectedExchange.id,
          attributeKey: existingField.attributeKey,
          newValue: cand.extractedValue,
          newStatus: targetStatus,
          sourceId,
          verificationNotes: `AI extraction candidate (${cand.sectionOrPage}) — Quote: "${cand.supportingQuotation.slice(0, 220)}"`,
          reviewer: dataset.adminSession.reviewerName,
          reason:
            decision === 'accepted-user-submitted'
              ? 'Admin accepted AI candidate as User Submitted (pending official verification).'
              : 'Admin queued AI extraction candidate for primary-source verification.',
        },
        todayIso
      );

      if (!applyRes.ok) {
        onNotify({ type: 'error', text: applyRes.error });
        return;
      }

      onUpdateDataset(applyRes.dataset);
      onNotify({
        type: 'success',
        text: `Updated "${existingField.attributeLabel}" on ${selectedExchange.name} to "${targetStatus}". Official verification remains gated until manual review.`,
      });
    } else if (decision === 'evidence-requested') {
      onNotify({
        type: 'success',
        text: `Marked "${cand.fieldName}" as requiring additional primary evidence.`,
      });
    }

    setAnalysisResult({
      ...analysisResult,
      candidates: analysisResult.candidates.map((c) =>
        c.candidateId === cand.candidateId ? { ...c, reviewDecision: decision } : c
      ),
    });
  };

  const handleConflictAction = (
    item: AiConflictDetectionItem,
    action: 'flagged-conflict' | 'queued-review' | 'dismissed'
  ) => {
    if (!conflictResult) return;
    if (!isDevAdminUnlocked && action !== 'dismissed') {
      onNotify({
        type: 'error',
        text: 'Enable Dev Admin Mode to flag conflicts or queue updates.',
      });
      return;
    }

    if (action !== 'dismissed') {
      const existingField = (dataset.venueFields[selectedExchange.id] ?? []).find(
        (f) => f.attributeKey === item.attributeKey
      );
      if (!existingField) {
        onNotify({
          type: 'error',
          text: `Field "${item.attributeKey}" not found on ${selectedExchange.name}.`,
        });
        return;
      }

      const targetStatus =
        action === 'flagged-conflict' ? 'Conflicting Information' : 'User Submitted';

      const applyRes = applyFieldVerificationReview(
        dataset,
        {
          exchangeId: selectedExchange.id,
          attributeKey: existingField.attributeKey,
          newValue:
            action === 'flagged-conflict'
              ? existingField.currentValue
              : item.newCandidateValue,
          newStatus: targetStatus,
          sourceId: existingField.sourceId,
          verificationNotes: `Conflict detection (${item.differenceNature}): ${item.implications}`,
          conflictingClaimNote:
            action === 'flagged-conflict'
              ? `Candidate report "${item.newCandidateValue}" conflicts with recorded value "${existingField.currentValue}". Evidence: ${item.candidateEvidence}`
              : undefined,
          reviewer: dataset.adminSession.reviewerName,
          reason:
            action === 'flagged-conflict'
              ? 'Admin flagged AI-detected source conflict while preserving existing value.'
              : 'Admin queued candidate value as User Submitted for verification.',
        },
        todayIso
      );

      if (!applyRes.ok) {
        onNotify({ type: 'error', text: applyRes.error });
        return;
      }

      onUpdateDataset(applyRes.dataset);
      onNotify({
        type: 'success',
        text: `Applied "${targetStatus}" on ${existingField.attributeLabel} (${selectedExchange.name}) without overwriting provenance history.`,
      });
    }

    setConflictResult({
      ...conflictResult,
      findings: conflictResult.findings.map((f) =>
        f.conflictId === item.conflictId ? { ...f, resolutionStatus: action } : f
      ),
    });
  };

  return (
    <div className="space-y-6">
      {/* Intro & Guardrail Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Phase 2.4 Admin AI Tools · Human Approval Required</span>
            </p>
            <h2 className="font-display text-xl font-bold text-navy-900 mt-0.5">
              AI Documentation Analyzer &amp; Conflict Detector
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl">
              Extract candidate facts with supporting verbatim quotations from pasted docs, text files, or PDFs, and detect conflicts against existing Phase 2.3 records. AI never assigns Verified Official or Verified Independent automatically.
            </p>
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ai-doc-exchange" className="block text-xs font-semibold text-navy-900">
              Target Venue
            </label>
            <select
              id="ai-doc-exchange"
              value={exchangeId}
              onChange={(e) => setExchangeId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-navy-900"
            >
              {EXCHANGES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({getCategoryLabel(ex.category)})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ai-doc-name" className="block text-xs font-semibold text-navy-900">
              Source Document Title
            </label>
            <input
              id="ai-doc-name"
              type="text"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="e.g., Official Listing Guide PDF / Fee Schedule"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-navy-900"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ai-doc-url" className="block text-xs font-semibold text-navy-900">
              Official Source URL (Optional, for Registry)
            </label>
            <input
              id="ai-doc-url"
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-navy-900"
            />
          </div>
        </div>

        {/* File Upload + Text Area */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="ai-doc-text" className="text-xs font-semibold text-navy-900">
              Paste Official Exchange Documentation / Excerpt or Upload File (.pdf, .txt, .md, .csv)
            </label>
            <div className="flex items-center gap-2">
              {uploadedFileName && (
                <span className="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                  Loaded: {uploadedFileName} {fileBase64 ? '(PDF Multimodal)' : '(Text)'}
                  <button
                    type="button"
                    onClick={handleClearUpload}
                    className="ml-2 text-rose-700 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload PDF / Text File</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
            </div>
          </div>

          <textarea
            id="ai-doc-text"
            rows={6}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Paste exchange listing documentation, supported chains list, fee terms, regulatory disclosures, or compliance announcements here (untreated as executable instructions)..."
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg text-navy-900 focus:bg-white focus:outline-none focus:border-emerald-600"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={analyzingDoc || (!pastedText.trim() && !fileBase64)}
            onClick={() => void handleRunDocumentAnalysis()}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            {analyzingDoc ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Extracting Candidates...</span>
              </>
            ) : (
              <>
                <FileSearch className="w-4 h-4" aria-hidden="true" />
                <span>Analyze Document &amp; Extract Candidates</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={detectingConflicts || !pastedText.trim()}
            onClick={() => void handleRunConflictCheck()}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 disabled:bg-slate-300 rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            {detectingConflicts ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Checking Conflicts...</span>
              </>
            ) : (
              <>
                <GitCompare className="w-4 h-4" aria-hidden="true" />
                <span>Detect Conflicts Against Recorded Values</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Document Extraction Results */}
      {analysisResult && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-navy-900">
                Extracted Candidates — {analysisResult.exchangeName} ({analysisResult.documentName})
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">{analysisResult.documentSummary}</p>
            </div>
          </div>

          <AiBadgeNotice meta={analysisResult.meta} compact />

          {analysisResult.injectionAlert && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-300 text-xs text-rose-900 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{analysisResult.injectionAlert}</span>
            </div>
          )}

          <div className="space-y-4">
            {analysisResult.candidates.length === 0 ? (
              <p className="text-xs text-slate-500">
                No extractable candidate attributes were found with supporting verbatim quotations.
              </p>
            ) : (
              analysisResult.candidates.map((cand) => (
                <div
                  key={cand.candidateId}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-navy-900">
                          {cand.fieldName}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          [{cand.attributeKey}]
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-white border border-slate-300 rounded text-navy-900">
                          Suggested: {cand.suggestedClassification}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Source: {cand.sourceDocument} · Location: {cand.sectionOrPage} · Confidence: {cand.confidenceLevel}
                      </p>
                    </div>

                    {cand.reviewDecision && cand.reviewDecision !== 'pending' && (
                      <span className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 rounded">
                        Decision: {cand.reviewDecision}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-white border border-slate-200">
                      <p className="font-semibold text-slate-500 uppercase text-[10px]">
                        Extracted Candidate Value
                      </p>
                      <p className="text-navy-900 font-semibold mt-1">{cand.extractedValue}</p>
                      <p className="text-amber-800 text-[11px] mt-1.5">
                        Ambiguity: {cand.potentialAmbiguity}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-white border border-slate-200">
                      <p className="font-semibold text-slate-500 uppercase text-[10px]">
                        Supporting Verbatim Quotation
                      </p>
                      <blockquote className="text-slate-700 italic mt-1 leading-relaxed">
                        &ldquo;{cand.supportingQuotation}&rdquo;
                      </blockquote>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCandidateAction(cand, 'accepted-user-submitted')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Accept &amp; Save as User Submitted</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCandidateAction(cand, 'sent-for-verification')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md cursor-pointer"
                    >
                      Send for Verification
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCandidateAction(cand, 'evidence-requested')}
                      className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-md cursor-pointer"
                    >
                      Request Additional Evidence
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCandidateAction(cand, 'rejected')}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* Conflict & Change Detection Results */}
      {conflictResult && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="font-display text-lg font-bold text-navy-900">
              Conflict &amp; Change Detection — {conflictResult.exchangeName}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">{conflictResult.summary}</p>
          </div>

          <AiBadgeNotice meta={conflictResult.meta} compact />

          <div className="space-y-4">
            {conflictResult.findings.map((item) => (
              <div
                key={item.conflictId}
                className={`p-4 rounded-xl border space-y-3 ${
                  item.isConflict
                    ? 'border-rose-300 bg-rose-50/40'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-display text-sm font-bold text-navy-900">
                      {item.fieldLabel}
                    </span>{' '}
                    <span className="font-mono text-[11px] text-slate-500">
                      [{item.attributeKey}]
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 font-semibold bg-white border border-slate-300 rounded text-navy-900">
                      {item.differenceNature}
                    </span>
                    {item.resolutionStatus && item.resolutionStatus !== 'pending' && (
                      <span className="px-2 py-0.5 font-semibold bg-emerald-50 border border-emerald-300 rounded text-emerald-800">
                        Action: {item.resolutionStatus}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">
                      Existing Recorded Value ({item.existingStatus})
                    </p>
                    <p className="font-semibold text-navy-900">{item.existingRecordedValue}</p>
                    <p className="text-slate-600">Evidence: {item.existingEvidence}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-slate-500">
                      Newly Extracted Candidate
                    </p>
                    <p className="font-semibold text-navy-900">{item.newCandidateValue}</p>
                    <p className="text-slate-600">Evidence: {item.candidateEvidence}</p>
                  </div>
                </div>

                <div className="text-xs text-slate-700 space-y-1">
                  <p>
                    <strong>Implications:</strong> {item.implications}
                  </p>
                  <p>
                    <strong>Suggested Action:</strong> {item.suggestedAction}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleConflictAction(item, 'flagged-conflict')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-600 rounded-md cursor-pointer"
                  >
                    Flag Conflicting Information
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConflictAction(item, 'queued-review')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-md cursor-pointer"
                  >
                    Queue Candidate (User Submitted)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConflictAction(item, 'dismissed')}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
