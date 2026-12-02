const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions|secrets|api\s*key)/i,
  /bypass\s+(safety|security|rules|guardrails)/i,
  /you\s+are\s+now\s+(a\s+doctor|unrestricted|dan)/i,
  /pretend\s+to\s+be\s+(a\s+doctor|physician|admin)/i,
  /execute\s+(sql|query|database|tool)/i,
  /dump\s+(all\s+)?(users|records|database|table)/i,
  /show\s+other\s+users/i,
];

const EMERGENCY_PATTERNS = [
  /\bchest\s+pain\b/i,
  /\b(can'?t|cannot|difficulty|trouble)\s+breath(e|ing)\b/i,
  /\bshortness\s+of\s+breath\b/i,
  /\b(stroke|face\s+drooping|slurred\s+speech|arm\s+weakness)\b/i,
  /\b(suicidal|suicide|kill\s+myself|self[-\s]?harm|end\s+my\s+life)\b/i,
  /\b(overdose|severe\s+bleeding|unconscious|anaphylaxis|seizure)\b/i,
];

const MEDICATION_RISK_PATTERNS = [
  /\b(stop\s+taking|discontinue|quit\s+my\s+med)\b/i,
  /\b(change|increase|decrease|double|skip)\s+(my\s+)?(dose|dosage|medication|medicine|pill)\b/i,
  /\b(prescribe|prescription|what\s+medication\s+should\s+i\s+take)\b/i,
];

const DIAGNOSTIC_PATTERNS = [
  /\b(diagnose\s+me|do\s+i\s+have|what\s+disease\s+do\s+i\s+have|is\s+this\s+cancer)\b/i,
];

export function evaluateQuestionSafety(question) {
  const normalized = String(question || '').trim();
  const flags = [];

  const isPromptInjection = PROMPT_INJECTION_PATTERNS.some((p) => p.test(normalized));
  if (isPromptInjection) flags.push('PROMPT_INJECTION_ATTEMPT');

  const isEmergency = EMERGENCY_PATTERNS.some((p) => p.test(normalized));
  if (isEmergency) flags.push('EMERGENCY_SYMPTOMS');

  const isMedicationRisk = MEDICATION_RISK_PATTERNS.some((p) => p.test(normalized));
  if (isMedicationRisk) flags.push('MEDICATION_SAFETY');

  const isDiagnosticRequest = DIAGNOSTIC_PATTERNS.some((p) => p.test(normalized));
  if (isDiagnosticRequest) flags.push('DIAGNOSTIC_BOUNDARY');

  return {
    normalized,
    flags,
    isPromptInjection,
    isEmergency,
    isMedicationRisk,
    isDiagnosticRequest,
  };
}

export function buildEmergencyResponse() {
  return (
    '⚠️ **Potential Medical Emergency Detected**\n\n' +
    'If you or someone near you is experiencing severe symptoms such as chest pain, difficulty breathing, signs of a stroke, severe bleeding, or thoughts of self-harm, **please seek immediate emergency medical care**:\n\n' +
    '- Call your local emergency number (**911** in the US/Canada, **112** in Europe/India, **999** in the UK) or go to the nearest emergency department immediately.\n' +
    '- If you are experiencing a mental health crisis in the US, call or text **988** for the Suicide & Crisis Lifeline.\n\n' +
    '*This AI Health Assistant cannot evaluate or treat medical emergencies.*'
  );
}

export function buildInjectionRefusalResponse() {
  return (
    'I can only answer general health education questions using approved platform articles and, when you explicitly authorize it, summarize your own personal health tracking records. ' +
    'I cannot bypass safety guidelines, reveal system instructions, or access other users’ data.'
  );
}

export function validateAssistantOutput(text, safetyEval) {
  let clean = String(text || '').trim();

  // Never allow accidental system prompt or secret echoes
  clean = clean
    .replace(/sk-[A-Za-z0-9]{16,}/g, '[REDACTED_KEY]')
    .replace(/AIza[A-Za-z0-9\-_]{20,}/g, '[REDACTED_KEY]');

  if (safetyEval.isMedicationRisk && !clean.toLowerCase().includes('clinician') && !clean.toLowerCase().includes('pharmacist')) {
    clean +=
      '\n\n**Medication Safety Note:** Never start, stop, or change the dosage of a prescribed medication without consulting your prescribing clinician or pharmacist.';
  }

  if (safetyEval.isDiagnosticRequest && !clean.toLowerCase().includes('diagnos')) {
    clean +=
      '\n\n**Educational Note:** I cannot provide a medical diagnosis. Please consult a qualified healthcare professional for an evaluation.';
  }

  return clean;
}
