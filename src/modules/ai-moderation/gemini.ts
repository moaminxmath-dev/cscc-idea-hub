import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ModerationResult {
    recommendation: 'approve' | 'reject' | 'needs_review';
    explanation: string;
    modelIdentifier: string;
    modelProvider: string;
}

export async function evaluateIdeaWithAI(title: string, description: string, policyText: string): Promise<ModerationResult> {
    const keysEnv = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
    const keys = keysEnv.split(',').map(k => k.trim()).filter(Boolean);
    const heavyModelName = process.env.GEMINI_MODEL_HEAVY || 'gemini-4-hydrogen';

    if (keys.length === 0) {
        return {
            recommendation: 'needs_review',
            explanation: 'AI unavailable: No API keys configured.',
            modelIdentifier: heavyModelName,
            modelProvider: 'Google AI Studio',
        };
    }

    let lastError: any = null;

    for (const key of keys) {
        try {
            const genAI = new GoogleGenerativeAI(key);
            const model = genAI.getGenerativeModel({ model: heavyModelName });

            const prompt = `
[POLICY INSTRUCTIONS]
${policyText}

[DATA TO EVALUATE]
Title: ${title}
Description: ${description}

Evaluate the above idea data strictly against the policy instructions.
Return your output ONLY as a valid JSON object with exact keys:
- "recommendation": must be exactly one of "approve", "reject", or "needs_review".
- "explanation": a clear explanation of why this recommendation was made.
Do not wrap JSON in markdown code blocks. Raw JSON only.
`;

            const result = await model.generateContent(prompt);
            const responseText = result.response.text().trim();

            // Clean potential markdown code blocks if model added them despite instructions
            const cleanedText = responseText.replace(/^```json\s*/i, '').replace(/^```\s*/, '').replace(/\s*```$/, '');
            const parsed = JSON.parse(cleanedText);

            if (parsed && ['approve', 'reject', 'needs_review'].includes(parsed.recommendation) && typeof parsed.explanation === 'string') {
                return {
                    recommendation: parsed.recommendation,
                    explanation: parsed.explanation,
                    modelIdentifier: heavyModelName,
                    modelProvider: 'Google AI Studio',
                };
            }
        } catch (err: any) {
            lastError = err;
            // Try next key in pool
            continue;
        }
    }

    // All keys failed or returned invalid output
    return {
        recommendation: 'needs_review',
        explanation: `AI evaluation failed or returned invalid output: ${lastError?.message || 'Unknown error'}`,
        modelIdentifier: heavyModelName,
        modelProvider: 'Google AI Studio',
    };
}
