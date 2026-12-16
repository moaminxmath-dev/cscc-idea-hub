/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

async function listModels() {
    const keysEnv = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
    const keys = keysEnv.split(',').map(k => k.trim()).filter(Boolean);

    if (keys.length === 0) {
        console.error('No GEMINI_API_KEYS found in environment.');
        process.exit(1);
    }

    console.log('Testing Gemini API key and listing available models...');
    
    try {
        const apiKey = keys[0];
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await res.json();
        
        if (data.models) {
            console.log('\nAvailable Gemini Models:');
            data.models.forEach((m: any) => {
                console.log(`- ${m.name} (${m.displayName})`);
            });
        } else {
            console.log('Response:', data);
        }
    } catch (err) {
        console.error('Failed to list models:', err);
    }
}

listModels();

