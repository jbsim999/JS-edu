// Author-only function, evaluated inside the actual product browser/desktop page.
// It imports only packaged public resources and never changes learner progress.
export async function qualifyRecoveryInBrowser() {
  const { loadRecoveryData, recoveryContext, recoverySource } = await import('/features/recovery-session.mjs');
  const { analyzeRecoverySource } = await import('/features/recovery-analysis.mjs');
  const { createBrowserRunner, fingerprintSource } = await import('/execution/browser-runner.mjs');
  const { createModuleRunner } = await import('/execution/module-runner.mjs');
  const { createDomRunner } = await import('/execution/dom-runner.mjs');
  const data = await loadRecoveryData();
  const entries = data.lessons.flatMap(lesson => lesson.variants.map(variant => ({ lesson, variant })));
  const executable = entries.filter(({ variant }) => variant.exercise.runner.kind !== 'reference-typing');
  const graders = new Map(executable.map(({ variant }) => [variant.exercise.id, variant.grader]));
  const exercises = executable.map(({ variant }) => variant.exercise);
  const loadGrader = async exercise => structuredClone(graders.get(exercise.id));
  const body = createBrowserRunner({ exercises: exercises.filter(exercise => exercise.runner.kind === 'function-body' && !exercise.hostRequirements?.includes('browser-dom')), loadGrader });
  const module = createModuleRunner({ exercises: exercises.filter(exercise => exercise.runner.kind === 'module-files'), loadGrader });
  const dom = createDomRunner({ exercises: exercises.filter(exercise => exercise.hostRequirements?.includes('browser-dom')), loadGrader });
  const started = performance.now();
  const report = { passed: true, lessons: data.lessons.length, variants: entries.length, referenceTypingVariants: entries.length - executable.length,
    executedVariants: 0, referenceChecks: 0, incorrectSources: 0, structuralRejections: 0, alternativeSources: 0, failures: [], results: [] };
  try {
    for (const { lesson, variant } of executable) {
      const runner = variant.exercise.hostRequirements?.includes('browser-dom') ? dom : variant.exercise.runner.kind === 'module-files' ? module : body;
      const identity = recoveryContext(lesson, variant);
      const submit = async text => {
        const source = recoverySource(variant, text);
        const sourceFingerprint = await fingerprintSource(source);
        return runner.submit({ ...identity, requestId: crypto.randomUUID(), source, sourceFingerprint });
      };
      const matches = result => result.status === 'success' && result.checks?.length === variant.grader.cases.length && result.checks.length > 0
        && result.checks.every((check, index) => check.passed === true && check.id === variant.grader.cases[index].id);
      const result = await submit(variant.referenceSource);
      let passed = matches(result);
      report.executedVariants++;
      report.referenceChecks += result.checks?.filter(check => check.passed).length || 0;
      if (!passed) report.failures.push({ exerciseId: variant.exercise.id, kind: 'reference', result });
      for (const source of variant.incorrectSources) {
        report.incorrectSources++;
        if (analyzeRecoverySource(variant, source).status !== 'valid') { report.structuralRejections++; continue; }
        const incorrect = await submit(source);
        const rejected = incorrect.status === 'checks-failed' && incorrect.checks?.some(check => check.passed === false)
          || ['compilation-error', 'module-load-error', 'runtime-error'].includes(incorrect.status);
        if (!rejected) { passed = false; report.failures.push({ exerciseId: variant.exercise.id, kind: 'incorrect', result: incorrect }); }
      }
      for (const source of variant.alternativeSources) {
        report.alternativeSources++;
        const alternative = await submit(source);
        if (!matches(alternative)) { passed = false; report.failures.push({ exerciseId: variant.exercise.id, kind: 'alternative', result: alternative }); }
      }
      report.results.push({ exerciseId: variant.exercise.id, passed, checks: result.checks?.length || 0 });
      report.passed &&= passed;
      globalThis.__recoveryQualificationProgress = { done: report.executedVariants, total: executable.length, failed: report.failures.length };
    }
  } finally { await body.cancel(); await module.cancel(); await dom.cancel(); }
  report.durationMs = Math.round(performance.now() - started);
  return report;
}
