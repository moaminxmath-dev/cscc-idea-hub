/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';

async function verifyAdmin() {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Unauthorized');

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

export async function getModerationQueue(page = 1, limit = 20) {
    await verifyAdmin();
    const supabase = await createClient();
    const offset = (page - 1) * limit;

    const { data, count, error } = await supabase
        .from('ideas')
        .select(`
            *,
            categories(name),
            profiles!ideas_author_id_fkey(username, display_name),
            moderation_reviews(ai_recommendation, ai_reason, model_identifier, model_provider, created_at)
        `, { count: 'exact' })
        .eq('status', 'pending')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

    if (error) throw new Error(error.message);

    // Sort reviews per idea by created_at DESC to pick the latest
    const formatted = (data || []).map((idea: any) => {
        const reviews = idea.moderation_reviews || [];
        reviews.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        return {
            ...idea,
            latest_review: reviews[0] || null,
        };
    });

    return { ideas: formatted, total: count || 0 };
}

export async function moderateIdea(ideaId: string, decision: 'approved' | 'rejected', reason: string, rejectReason?: string) {
    await verifyAdmin();
    const supabase = await createClient();

    const { error } = await supabase.rpc('moderate_idea', {
        p_idea_id: ideaId,
        p_decision: decision,
        p_reason: reason,
        p_reject_reason: rejectReason || null,
    });

    if (error) throw new Error(error.message);
    revalidatePath('/admin/ideas');
    revalidatePath('/');
    revalidatePath('/admin/ideas');
    revalidatePath('/');
    revalidatePath('/ideas/' + ideaId);
    return { success: true };
}

export async function setFeaturedIdea(ideaId: string, featured: boolean) {
    await verifyAdmin();
    const supabase = await createClient();

    const { error } = await supabase.rpc('set_featured_idea', {
        p_idea_id: ideaId,
        p_featured: featured,
    });

    if (error) throw new Error(error.message);
    revalidatePath('/admin/ideas');
    revalidatePath('/');
    revalidatePath('/admin/ideas');
    revalidatePath('/');
    revalidatePath('/ideas/' + ideaId);
    return { success: true };
}

export async function getMembers(search = '', status = 'all', page = 1, limit = 20) {
    await verifyAdmin();
    const supabase = await createClient();
    const offset = (page - 1) * limit;

    let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' });

    if (search.trim()) {
        query = query.ilike('username', `%${search.trim()}%`);
    }
    if (status !== 'all') {
        query = query.eq('account_status', status);
    }

    const { data, count, error } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

    if (error) throw new Error(error.message);
    return { members: data || [], total: count || 0 };
}


export async function suspendMember(memberId: string, reason: string, internalNote?: string) {
    await verifyAdmin();
    const supabase = await createClient();

    const { error: rpcError } = await supabase.rpc('suspend_member', {
        p_target_id: memberId,
        p_reason: reason,
        p_internal_note: internalNote || null,
    });

    if (rpcError) throw new Error(rpcError.message);

    const adminClient = createAdminClient();
    const { error: authError } = await adminClient.auth.admin.updateUserById(memberId, {
        ban_duration: '87600h',
    });

    if (authError) {
        console.error('Failed to apply Supabase Auth ban:', authError.message);
        throw new Error(`Suspended in DB, but Auth ban failed: ${authError.message}. Please retry.`);
    }

    revalidatePath('/admin/members');
    return { success: true };
}

export async function restoreMember(memberId: string) {
    await verifyAdmin();
    const supabase = await createClient();

    const { error: rpcError } = await supabase.rpc('restore_member', {
        p_target_id: memberId,
    });

    if (rpcError) throw new Error(rpcError.message);

    const adminClient = createAdminClient();
    const { error: authError } = await adminClient.auth.admin.updateUserById(memberId, {
        ban_duration: 'none',
    });

    if (authError) {
        console.error('Failed to lift Supabase Auth ban:', authError.message);
        throw new Error(`Restored in DB, but Auth unban failed: ${authError.message}. Please retry.`);
    }

    revalidatePath('/admin/members');
    return { success: true };
}

export async function getStats() {
    await verifyAdmin();
    const supabase = await createClient();

    const [
        { count: memberCount },
        { count: pendingIdeas },
        { count: approvedIdeas },
        { count: rejectedIdeas },
        { count: archivedIdeas },
        { count: commentCount },
        { count: voteCount },
    ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('ideas').select('*', { count: 'exact', head: true }).eq('status', 'pending').is('deleted_at', null),
        supabase.from('ideas').select('*', { count: 'exact', head: true }).eq('status', 'approved').is('deleted_at', null),
        supabase.from('ideas').select('*', { count: 'exact', head: true }).eq('status', 'rejected').is('deleted_at', null),
        supabase.from('ideas').select('*', { count: 'exact', head: true }).eq('status', 'archived').is('deleted_at', null),
        supabase.from('comments').select('*', { count: 'exact', head: true }).is('deleted_at', null),
        supabase.from('votes').select('*', { count: 'exact', head: true }),
    ]);

    return {
        members: memberCount || 0,
        ideas: {
            pending: pendingIdeas || 0,
            approved: approvedIdeas || 0,
            rejected: rejectedIdeas || 0,
            archived: archivedIdeas || 0,
        },
        comments: commentCount || 0,
        votes: voteCount || 0,
    };
}

export async function getAuditLog(page = 1, limit = 20) {
    await verifyAdmin();
    const supabase = await createClient();
    const offset = (page - 1) * limit;

    const { data, count, error } = await supabase
        .from('audit_log')
        .select(`
            *,
            profiles!audit_log_actor_id_fkey(username, display_name)
        `, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

    if (error) throw new Error(error.message);
    return { logs: data || [], total: count || 0 };
}

