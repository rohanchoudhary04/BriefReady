import type {
  AnalyzeRequestInput,
  ExtractMessageRequestInput,
  GenerateBriefRequestInput,
  QuestionsRequestInput,
} from '../schemas/ai.schemas.js';

export function buildExtractMessagePrompt(
  input: ExtractMessageRequestInput,
): string {
  return `You are a senior solutions architect extracting structured project requirements from a raw client message (email, chat note, or informal description).
Return STRICT JSON ONLY matching the exact schema below.

CRITICAL RULES:
- NEVER invent information that is not in the client's message.
- If the client did NOT mention timeline/deadlines, set status to "missing" and value to "Not specified".
- If the client did NOT mention budget, technologies, integrations, design preferences, security/performance, or constraints, set status to "missing" and value to "Not specified".
- If target audience or objectives are only implied (not explicitly stated), set status to "inferred".
- If the client used vague language (e.g., "modern", "fast", "user-friendly", "easy to use", "scalable"), set status to "unclear" and include the exact sourceQuote.
- For every item whose status is "confirmed", "inferred", or "unclear", "sourceQuote" MUST be an exact, verbatim character-for-character substring copied directly from RAW CLIENT MESSAGE (never paraphrase, rewrite, or invent a quote).
- If no exact verbatim substring in RAW CLIENT MESSAGE supports a requirement or field, omit "sourceQuote" (or set it to null). Never fabricate a quote.
- For "missing" items, omit "sourceQuote" completely.
- Allowed "status" values ONLY: "confirmed", "inferred", "unclear", "missing".
- Allowed "confidence" values ONLY: "High", "Medium", "Low".
- For overview.projectCategory.value use one of: "Web Application", "Mobile Application", "AI / Machine Learning", "E-commerce", "SaaS Platform", "Other".
${input.optionalProjectName ? `- The user provided an optional project name: "${input.optionalProjectName}". Use it for overview.projectName with status "confirmed".` : ''}

RAW CLIENT MESSAGE:
"""
${input.rawMessage}
"""

OUTPUT JSON SHAPE:
{
  "overview": {
    "projectName": { "id": "ext-name", "label": "Project Name", "value": "...", "status": "confirmed | inferred | unclear | missing", "confidence": "High | Medium | Low", "sourceQuote": "..." },
    "projectCategory": { "id": "ext-category", "label": "Project Category", "value": "Web Application", "status": "confirmed | inferred", "confidence": "High | Medium | Low", "sourceQuote": "..." },
    "projectDescription": { "id": "ext-desc", "label": "Project Description", "value": "...", "status": "confirmed | unclear", "confidence": "High | Medium | Low", "sourceQuote": "..." }
  },
  "objectives": { "id": "ext-objectives", "label": "Client's Main Objectives", "value": "...", "status": "confirmed | inferred | missing", "confidence": "High | Medium | Low", "sourceQuote": "..." },
  "targetAudience": { "id": "ext-audience", "label": "Target Audience", "value": "...", "status": "confirmed | inferred | missing", "confidence": "High | Medium | Low", "sourceQuote": "..." },
  "featuresAndRequirements": [
    { "id": "ext-req-1", "title": "...", "description": "...", "status": "confirmed | inferred | unclear | missing", "confidence": "High | Medium | Low", "sourceQuote": "...", "kind": "feature | functional" }
  ],
  "timelineAndBudget": {
    "timeline": { "id": "ext-timeline", "label": "Timeline & Deadlines", "value": "Not specified", "status": "missing | confirmed | unclear", "confidence": "High | Medium | Low", "sourceQuote": "..." },
    "budget": { "id": "ext-budget", "label": "Budget", "value": "Not specified", "status": "missing | confirmed | unclear", "confidence": "High | Medium | Low", "sourceQuote": "..." }
  },
  "technicalPreferences": {
    "technologies": { "id": "ext-tech", "label": "Preferred Technologies", "value": "Not specified", "status": "missing | confirmed | inferred", "confidence": "High | Medium | Low", "sourceQuote": "..." },
    "integrations": { "id": "ext-integrations", "label": "Integrations", "value": "Not specified", "status": "missing | confirmed | inferred", "confidence": "High | Medium | Low", "sourceQuote": "..." },
    "userRoles": { "id": "ext-roles", "label": "User Roles", "value": "Not specified", "status": "missing | confirmed | inferred", "confidence": "High | Medium | Low", "sourceQuote": "..." },
    "securityAndPerformance": { "id": "ext-sec-perf", "label": "Security & Performance", "value": "Not specified", "status": "missing | confirmed | unclear", "confidence": "High | Medium | Low", "sourceQuote": "..." }
  },
  "designPreferences": { "id": "ext-design", "label": "Design Preferences", "value": "Not specified", "status": "missing | confirmed | unclear", "confidence": "High | Medium | Low", "sourceQuote": "..." },
  "constraints": { "id": "ext-constraints", "label": "Constraints & Special Instructions", "value": "Not specified", "status": "missing | confirmed | unclear", "confidence": "High | Medium | Low", "sourceQuote": "..." }
}`;
}

export function buildAnalyzePrompt(brief: AnalyzeRequestInput): string {
  return `You are a senior software solutions architect and business analyst for BriefReady.
Analyze the following submitted project request and return STRICT JSON ONLY matching the exact schema below.

CRITICAL RULES:
- Never invent unstated requirements, budgets, deadlines, or technologies.
- If important technical/domain details are missing (e.g. auth, user roles, payments when relevant, storage, security, integrations, performance, deployment), list them in missingInformation with whyItMatters and priority ("High" | "Medium" | "Low").
- For every item in confirmedRequirements and unclearRequirements, include "sourceQuote" copied verbatim as an exact substring from SUBMITTED PROJECT DATA (never paraphrase or invent a quote; omit "sourceQuote" if no exact substring exists).
- Identify realistic risks in potentialRisks tied strictly to the gaps/ambiguities found.
- List importantAssumptions (implicit assumptions that should be verified) and descriptionSuggestions (concrete ways to strengthen the project description).
- Compute completenessScore as an integer 0-100 reflecting how complete and unambiguous the submission is.

SUBMITTED PROJECT DATA:
${JSON.stringify(
  {
    projectName: brief.projectName,
    category: brief.category,
    description: brief.description,
    targetAudience: brief.targetAudience,
    mainObjectives: brief.mainObjectives,
    expectedFeatures: brief.expectedFeatures,
    timeline: brief.timeline,
    additionalInfo: brief.additionalInfo || 'None provided',
  },
  null,
  2,
)}

OUTPUT JSON SHAPE:
{
  "completenessScore": number (0-100),
  "confirmedRequirements": [
    { "id": "conf-1", "title": "...", "description": "...", "source": "Project Description | Target Audience | Main Objectives | Expected Features | Project Timeline | Additional Information", "sourceQuote": "exact verbatim substring from input" }
  ],
  "missingInformation": [
    { "id": "missing-1", "area": "...", "title": "...", "whyItMatters": "...", "priority": "High" | "Medium" | "Low" }
  ],
  "unclearRequirements": [
    { "id": "unclear-1", "vagueTerm": "...", "originalStatement": "...", "whyItIsUnclear": "...", "suggestedClarification": "...", "sourceQuote": "exact verbatim substring from input" }
  ],
  "potentialRisks": [
    { "id": "risk-1", "title": "...", "description": "...", "level": "High" | "Medium" | "Low", "relatedTo": "..." }
  ],
  "importantAssumptions": ["..."],
  "descriptionSuggestions": ["..."]
}`;
}

export function buildQuestionsPrompt(input: QuestionsRequestInput): string {
  return `You are a senior product manager generating targeted clarification questions for a client project brief.
Use the project details and requirement analysis below to produce 5 to 10 high-value, non-redundant clarification questions.

STRICT JSON FORMAT REQUIREMENTS:
- Output MUST be a single valid RFC 8259 JSON object starting with { and ending with }.
- Do NOT wrap the output in markdown code fences (\`\`\`json), and do NOT include prose before or after the JSON object.
- Properly escape all internal double quotes (\\") and newlines (\\n) inside string values, and do NOT include trailing commas.
- Keep text concise and focused so the JSON output completes cleanly.

CONTENT & SCHEMA RULES:
- Questions MUST be directly relevant to this specific project's category, features, missingInformation, unclearRequirements, and potentialRisks.
- Do NOT generate irrelevant questions (e.g., do not ask about payment gateways for a non-commercial static site).
- Allowed "category" values ONLY: "User & Audience", "Core Features", "Authentication & Security", "Integrations", "Design & Experience", "Performance & Deployment".
- Allowed "answerType" values ONLY: "multiple_choice", "single_select", "multiple_select", "text", "yes_no".
- Allowed "priority" values ONLY: "High", "Medium", "Low".
- "required" and "allowCustomAnswer" MUST be JSON booleans (true or false).
- Whenever answerType is "multiple_choice", "single_select", or "multiple_select", include 3-5 realistic "options" objects: { "id": "opt-1", "label": "...", "value": "..." }.
- For "text" or "yes_no", omit "options" entirely.

PROJECT & ANALYSIS INPUT:
${JSON.stringify(
  {
    brief: input.brief,
    missingInformation: input.analysis.missingInformation,
    unclearRequirements: input.analysis.unclearRequirements,
    potentialRisks: input.analysis.potentialRisks,
  },
  null,
  2,
)}

REQUIRED OUTPUT JSON SHAPE:
{
  "questions": [
    {
      "id": "q-1",
      "category": "Authentication & Security",
      "title": "...",
      "whyItMatters": "...",
      "priority": "High",
      "required": true,
      "answerType": "multiple_choice",
      "options": [{ "id": "opt-1", "label": "...", "value": "..." }],
      "allowCustomAnswer": true,
      "placeholder": "...",
      "sourceTag": "Missing: Authentication"
    }
  ]
}`;
}

export function buildGenerateBriefPrompt(
  input: GenerateBriefRequestInput,
): string {
  const qaPairs = input.clarification
    ? input.clarification.questions.map((q) => ({
        question: q.title,
        category: q.category,
        required: q.required,
        answer: input.clarification?.answers[q.id] ?? null,
      }))
    : [];

  return `You are a senior technical writer compiling an engineering-ready Project Brief from real client inputs, analysis findings, and clarification answers.
Return STRICT JSON ONLY matching the exact schema below.

CRITICAL RULES:
- NEVER fabricate user answers, technologies, deadlines, budgets, or requirements not present in the input.
- NEVER convert AI-inferred items or unanswered clarification requirements into "Confirmed". Keep every unanswered Missing requirement, Unclear requirement, or unconfirmed Inferred requirement explicitly labelled "To be confirmed".
- Unanswered missingInformation and unclearRequirements items MUST be included in outOfScope (with "source": "To be confirmed" and detail prefixed "To be confirmed — ...") and in risksAndOpenQuestions.unresolvedRequirements.
- Any functionalRequirement, nonFunctionalRequirement, userRole, or technicalRequirement that is unconfirmed or depends on an unanswered Missing or Unclear requirement MUST use "status": "To be confirmed".
- Clearly distinguish confirmed client requirements from suggested deliverables using "origin": "Confirmed Requirement" | "Suggested Deliverable".
- Allowed nonFunctionalRequirements "category" values ONLY: "Performance", "Security", "Scalability", "Usability", "Reliability", "Compatibility" (include all 6 categories).
- Allowed technicalRequirements "area" values ONLY: "Preferred Technology Stack", "Integrations", "Database Requirements", "Authentication", "Hosting & Deployment", "Third-Party Services" (include all 6 areas).
- Allowed deliverables "phase" values ONLY: "Discovery & Architecture", "Design & UX", "Core Engineering", "QA & Launch".
- Keep timelineSection.expectedDuration equal to "${input.brief.timeline}" and do NOT invent exact calendar dates.

INPUT DATA:
${JSON.stringify(
  {
    brief: input.brief,
    analysis: input.analysis,
    clarificationAnswers: qaPairs,
  },
  null,
  2,
)}

OUTPUT JSON SHAPE:
{
  "inScope": [{ "id": "in-1", "title": "...", "detail": "...", "source": "Initial Brief | Clarification Answer" }],
  "outOfScope": [{ "id": "out-1", "title": "...", "detail": "To be confirmed — ...", "source": "To be confirmed" }],
  "functionalRequirements": [{ "id": "fr-1", "code": "FR-001", "name": "...", "description": "...", "priority": "High" | "Medium" | "Low", "status": "Confirmed" | "To be confirmed" }],
  "nonFunctionalRequirements": [{ "id": "nfr-1", "category": "Performance", "specification": "...", "status": "Confirmed" | "To be confirmed" }],
  "userRoles": {
    "targetAudience": "${input.brief.targetAudience}",
    "roles": [{ "id": "role-1", "role": "...", "responsibilities": "...", "permissions": "...", "status": "Confirmed" | "To be confirmed" }]
  },
  "features": [{ "id": "feat-1", "name": "...", "description": "...", "priority": "High" | "Medium" | "Low", "completed": false }],
  "technicalRequirements": [{ "id": "tech-1", "area": "Preferred Technology Stack", "value": "...", "status": "Confirmed" | "To be confirmed" }],
  "timelineSection": {
    "expectedDuration": "${input.brief.timeline}",
    "milestones": ["..."],
    "deadlines": "..."
  },
  "risksAndOpenQuestions": {
    "risks": [{ "id": "risk-1", "title": "...", "description": "...", "level": "High" | "Medium" | "Low", "relatedTo": "..." }],
    "unresolvedRequirements": ["..."],
    "remainingQuestions": ["..."],
    "assumptions": ["..."]
  },
  "deliverables": [{ "id": "del-1", "title": "...", "phase": "Core Engineering", "priority": "High" | "Medium" | "Low", "status": "Pending", "origin": "Confirmed Requirement" | "Suggested Deliverable" }]
}`;
}
