/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

async function verifyAdmin() {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) throw new Error('Unauthorized');

    const { data: profile } = await supabase
        .from('profiles')
        .select('role, account_status')
        .eq('id', user.id)
        .single();

    if (!profile || profile.role !== 'admin' || profile.account_status !== 'active') {
        throw new Error('Forbidden: Admin access required');
    }
    return user.id;
}

export async function getPolicies() {
    await verifyAdmin();
    const supabase = await createClient();
    const { data, error } = await supabase
        .from('moderation_policies')
        .select('*, profiles!moderation_policies_created_by_fkey(username, display_name)')
        .order('version', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
}

export async function createPolicyVersion(policyText: string) {
    const adminId = await verifyAdmin();
    const supabase = await createClient();

    // Get max version
    const { data: latest } = await supabase
        .from('moderation_policies')
        .select('version')
        .order('version', { ascending: false })
        .limit(1)
        .single();

    const nextVersion = (latest?.version || 0) + 1;

    const { error } = await supabase
        .from('moderation_policies')
        .insert({
            version: nextVersion,
            policy_text: policyText.trim(),
            is_active: false,
            created_by: adminId,
        });

    if (error) throw new Error(error.message);
    revalidatePath('/admin/policies');
    return { success: true, version: nextVersion };
}

export async function activatePolicy(policyId: string) {
    const adminId = await verifyAdmin();
    const supabase = await createClient();

    // Begin transaction via RPC or sequential updates since unique partial index ensures single active
    // First deactivate all
    await supabase.from('moderation_policies').update({ is_active: false }).eq('is_active', true);

    // Then activate target
    const { error } = await supabase
        .from('moderation_policies')
        .update({ is_active: true, activated_at: new Date().toISOString() })
        .eq('id', policyId);

    if (error) throw new Error(error.message);
    revalidatePath('/admin/policies');
    return { success: true };
}

