'use server';

import { createClient } from '@/lib/supabase/server';
import { getWritingAssistance } from './gemini';

export async function requestWritingAssistance(text: string) {
    if (!text || text.trim().length === 0) {
        return { success: false, error: 'Text cannot be empty.' };
    }
    if (text.trim().length > 5000) {
        return { success: false, error: 'Text exceeds maximum length of 5000 characters.' };
    }

    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
        return { success: false, error: 'Not authenticated' };
    }

    const dailyLimit = Number(process.env.AI_ASSIST_DAILY_LIMIT) || 20;

    // Check and increment daily usage atomically in SQL
    const { data: allowed, error: rpcError } = await supabase.rpc('check_and_increment_ai_assist', {
        p_user_id: user.id,
        p_limit: dailyLimit,
    });

    if (rpcError || !allowed) {
        return { success: false, error: 'Daily AI writing assistance limit reached (20 requests per day).' };
    }

    // Call Gemini light model with key rotation
    const result = await getWritingAssistance(text.trim());
    if (!result.success) {
        return { success: false, error: result.error || 'unavailable, try again later' };
    }

    return {
        success: true,
        improvedText: result.improvedText,
        notes: result.notes,
    };
}
