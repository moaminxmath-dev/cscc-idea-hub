/* eslint-disable @typescript-eslint/no-explicit-any */
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

async function listModels() {
    const keysEnv = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
    const keys = keysEnv.split(',').map(k => k.trim()).filter(Boolean);

    if (keys.length === 0) {
        console.error('No Gemini API keys found in environment variables.');
        process.exit(1);
    }

    console.log(`Testing ${keys.length} API key(s)...\n`);

    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        try {
            const genAI = new GoogleGenerativeAI(key);
            // Note: GoogleGenerativeAI SDK does not have a direct listModels method on the main class in some versions,
            // but we can test generating content or fetch from the REST API endpoint.
            const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
            const res = await fetch(url);
            const data = await res.json();

            console.log(`--- Key #${i + 1} (${key.substring(0, 6)}...) ---`);
            if (data.models) {
                data.models.forEach((m: any) => {
                    console.log(`  - ${m.name} (${m.supportedGenerationMethods?.join(', ')})`);
                });
            } else {
                console.log('  Response:', data);
            }
            console.log('');
        } catch (err: any) {
            console.error(`--- Key #${i + 1} failed:`, err.message);
        }
    }
}

listModels();

