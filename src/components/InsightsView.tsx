import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, HeartHandshake, Info } from 'lucide-react';
import { useWellness } from '../context/WellnessContext';
import { formatPrettyDate } from '../utils/cycleEngine';
import { exportReportToPdf } from '../lib/pdfExport';

interface InsightsViewProps {
  onOpenLogPeriod: () => void;
}

export function InsightsView({ onOpenLogPeriod }: InsightsViewProps) {
  const { data, prediction, insightsData, reports, loadSampleData, showToast } =
    useWellness();

  const cycleChartData = prediction.cycleLengths.map((c) => ({
    label: formatPrettyDate(c.startDate),
    days: c.length,
  }));

  const phaseChartData = insightsData.phaseMetrics.filter((p) => p.logCount > 0);
  const topSymptoms = insightsData.symptomFrequencies.slice(0, 6);

  const hasAnyContent =
    data.cycles.length > 0 || insightsData.totalLogs > 0;

  return (
    <div className="space-y-8 animate-fade-in">
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--text-muted)] mb-1">
            Patterns &amp; monthly summaries
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-[var(--text-primary)]">
            Insights &amp; Reports
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-2xl leading-relaxed">
            Observations gently gathered from your recorded logs. Patterns reflect your history only and never replace medical care or confirm ovulation.
          </p>
        </div>
      </section>

      {!hasAnyContent ? (
        <section className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-10 text-center">
          <h2 className="font-display text-3xl text-[var(--text-primary)] mb-3">
            Your patterns will grow here
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed mb-6">
            Start by logging a confirmed period or a few daily check-ins. We never fabricate missing history — every chart and insight updates strictly from what you record.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOpenLogPeriod}
              className="min-h-[44px] px-6 rounded-full bg-plum-700 text-white dark:bg-rose-400 dark:text-plum-950 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Log first period
            </button>
            <button
              type="button"
              onClick={() => void loadSampleData()}
              className="min-h-[44px] px-6 rounded-full bg-[var(--surface-subtle)] text-[var(--text-primary)] text-sm font-medium hover:opacity-85 transition-opacity"
            >
              Explore with 4 sample cycles
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Key Cycle Statistics Row */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                label: 'Average cycle',
                value: prediction.completedCycleCount
                  ? `${prediction.weightedCycleLength} d`
                  : `${prediction.averageCycleLength} d*`,
                note: prediction.completedCycleCount
                  ? `${prediction.completedCycleCount} completed`
                  : 'Initial estimate',
              },
              {
                label: 'Shortest / longest',
                value:
                  prediction.shortestCycle && prediction.longestCycle
                    ? `${prediction.shortestCycle}–${prediction.longestCycle} d`
                    : '—',
                note: prediction.cycleLengthVariation !== null
                  ? `±${prediction.cycleLengthVariation} d variation`
                  : 'Needs 2+ cycles',
              },
              {
                label: 'Avg. bleeding',
                value: `${prediction.averagePeriodDuration} d`,
                note: `${prediction.recordedCycleCount} recorded`,
              },
              {
                label: 'Avg. pain',
                value:
                  insightsData.averagePainIntensity !== null
                    ? `${insightsData.averagePainIntensity}/10`
                    : '—',
                note: `${insightsData.totalLogs} daily logs`,
              },
              {
                label: 'Data confidence',
                value: prediction.confidenceLabel.replace(' confidence', ''),
                note: prediction.confidence === 'high' ? 'Steady history' : 'Keeps adapting',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-5"
              >
                <p className="text-xs text-[var(--text-muted)] mb-1">{stat.label}</p>
                <p className="font-display text-3xl text-[var(--text-primary)] tabular-nums leading-none mb-1.5">
                  {stat.value}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">{stat.note}</p>
              </div>
            ))}
          </section>

          {/* Charts Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6">
              <h2 className="font-display text-2xl text-[var(--text-primary)] mb-1">
                Cycle length comparison
              </h2>
              <p className="text-xs text-[var(--text-muted)] mb-5">
                Days between confirmed period start dates
              </p>
              {cycleChartData.length > 0 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cycleChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,91,126,0.14)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#786777' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[15, 45]} tick={{ fontSize: 11, fill: '#786777' }} axisLine={false} tickLine={false} width={30} />
                      <Tooltip
                        cursor={{ fill: 'rgba(130, 91, 126, 0.08)' }}
                        contentStyle={{
                          borderRadius: '14px',
                          backgroundColor: 'var(--surface-card)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--surface-border)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        isAnimationActive={false}
                        dataKey="days"
                        name="Cycle days"
                        fill="#a65c6e"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={44}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] py-12 text-center">
                  Record at least two period start dates to visualize cycle length comparisons.
                </p>
              )}
            </div>

            <div className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6">
              <h2 className="font-display text-2xl text-[var(--text-primary)] mb-1">
                Energy &amp; sleep by phase
              </h2>
              <p className="text-xs text-[var(--text-muted)] mb-5">
                Average ratings (1–5) from your daily records
              </p>
              {phaseChartData.length > 0 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={phaseChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(130,91,126,0.14)" vertical={false} />
                      <XAxis dataKey="phase" tick={{ fontSize: 11, fill: '#786777' }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: '#786777' }} axisLine={false} tickLine={false} width={24} />
                      <Tooltip
                        cursor={{ fill: 'rgba(130, 91, 126, 0.08)' }}
                        contentStyle={{
                          borderRadius: '14px',
                          backgroundColor: 'var(--surface-card)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--surface-border)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        isAnimationActive={false}
                        dataKey="avgEnergy"
                        name="Energy"
                        fill="#776a96"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={28}
                      />
                      <Bar
                        isAnimationActive={false}
                        dataKey="avgSleep"
                        name="Sleep"
                        fill="#638273"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={28}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] py-12 text-center">
                  Log sleep and energy ratings during check-ins to see how they shift across phases.
                </p>
              )}
            </div>
          </section>

          {/* Observed Patterns & Common Symptoms */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7">
              <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)] mb-5">
                Personalized observations
              </h2>
              {insightsData.insights.length > 0 ? (
                <div className="divide-y divide-[var(--surface-border)]">
                  {insightsData.insights.map((ins) => (
                    <article key={ins.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-2 mb-1">
                        {ins.category === 'awareness' ? (
                          <HeartHandshake className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" aria-hidden="true" />
                        ) : (
                          <Info className="w-4 h-4 text-lavender-600 dark:text-lavender-300 shrink-0" aria-hidden="true" />
                        )}
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {ins.title}
                        </h3>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed pl-6">
                        {ins.detail}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Keep logging your symptoms, sleep, and mood across a cycle or two. Once recurring patterns emerge, thoughtful plain-language observations will appear here.
                </p>
              )}
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-7">
              <h2 className="font-display text-2xl sm:text-3xl text-[var(--text-primary)] mb-5">
                Most logged symptoms
              </h2>
              {topSymptoms.length > 0 ? (
                <div className="space-y-4">
                  {topSymptoms.map((s) => {
                    const max = topSymptoms[0].count || 1;
                    return (
                      <div key={s.symptom}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-[var(--text-primary)]">
                            {s.symptom}
                          </span>
                          <span className="text-[var(--text-muted)] tabular-nums">
                            {s.count} {s.count === 1 ? 'log' : 'logs'}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-rose-500 dark:bg-rose-400"
                            style={{ width: `${(s.count / max) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  No symptoms recorded yet.
                </p>
              )}
            </div>
          </section>

          {/* Monthly Cycle Reports */}
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-3xl text-[var(--text-primary)]">
                Monthly cycle reports
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Download any summary as a formatted PDF to keep or share with your doctor.
              </p>
            </div>

            {reports.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {reports.map((report) => (
                  <article
                    key={report.id}
                    className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 flex flex-col justify-between gap-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <p className="text-xs text-[var(--text-muted)]">
                            {formatPrettyDate(report.cycleStart)} – {formatPrettyDate(report.cycleEnd)}
                          </p>
                          <h3 className="font-display text-2xl text-[var(--text-primary)]">
                            {report.label}
                          </h3>
                        </div>
                        <span className="text-xs font-semibold text-rose-600 dark:text-rose-300 tabular-nums shrink-0">
                          {report.cycleDuration} days
                        </span>
                      </div>

                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
                        {report.summaryText}
                      </p>

                      <div className="grid grid-cols-3 gap-3 py-3 border-y border-[var(--surface-border)] text-xs">
                        <div>
                          <span className="text-[var(--text-muted)] block">Bleeding</span>
                          <span className="font-medium text-[var(--text-primary)] capitalize">
                            {report.periodDuration} d · {report.averageBleeding}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block">Avg. pain</span>
                          <span className="font-medium text-[var(--text-primary)] tabular-nums">
                            {report.averagePain ? `${report.averagePain}/10` : '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block">Avg. sleep</span>
                          <span className="font-medium text-[var(--text-primary)] tabular-nums">
                            {report.averageSleep ? `${report.averageSleep}/5` : '—'}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[var(--text-muted)] mt-3">
                        {report.deltaFromPrevious}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-[var(--text-muted)]">
                        Next est.: {report.nextPredictedPeriod}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          exportReportToPdf(
                            report,
                            data.profile.displayName || 'Hilu',
                            prediction
                          );
                          showToast('PDF report downloaded');
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-full bg-[var(--surface-subtle)] hover:bg-rose-100 dark:hover:bg-plum-700 text-[var(--text-primary)] text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Export PDF</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                Log a period start date to generate your first cycle report.
              </p>
            )}
          </section>

          <p className="text-xs text-[var(--text-muted)] leading-relaxed pt-2 border-t border-[var(--surface-border)]">
            Wellness note: Observed patterns are informational only. This app does not diagnose PCOS, endometriosis, hormonal disorders, or pregnancy, and cannot be used for contraception. If you notice persistent irregularities, heavy bleeding, or severe pain, please consult a qualified healthcare professional.
          </p>
        </>
      )}
    </div>
  );
}
