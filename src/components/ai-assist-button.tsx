'use client';

import { useState } from 'react';
import { requestWritingAssistance } from '@/modules/ai-moderation/assist-actions';

interface AIAssistButtonProps {
    text: string;
    onAccept: (newText: string) => void;
}

export default function AIAssistButton({ text, onAccept }: AIAssistButtonProps) {
    const [loading, setLoading] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [originalText, setOriginalText] = useState('');
    const [improvedText, setImprovedText] = useState('');
    const [notes, setNotes] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);

    const handleAssist = async () => {
        if (!text || text.trim().length < 10) {
            setError('Please enter at least 10 characters before using AI assistance.');
            return;
        }
        setError(null);
        setLoading(true);

        const res = await requestWritingAssistance(text);
        setLoading(false);

        if (!res.success) {
            setError(res.error || 'unavailable, try again later');
            return;
        }

        setOriginalText(text);
        setImprovedText(res.improvedText || '');
        setNotes(res.notes || []);
        setModalOpen(true);
    };

    return (
        <>
            <div className="flex items-center gap-2 mt-1">
                <button
                    type="button"
                    onClick={handleAssist}
                    disabled={loading}
                    className="inline-flex items-center text-xs font-medium text-blue-600 hover:text-blue-800 bg-blue-50 px-2.5 py-1 rounded border border-blue-200 transition"
                >
                    {loading ? 'AI is thinking...' : '✨ Improve with AI'}
                </button>
                {error && <span className="text-xs text-red-600">{error}</span>}
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b pb-3">
                            <h3 className="text-lg font-bold">AI Writing Assistant Suggestions</h3>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                            >
                                &times;
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-1">Original Text</h4>
                                <div className="p-3 bg-gray-50 rounded border text-sm whitespace-pre-wrap h-48 overflow-y-auto font-sans">
                                    {originalText}
                                </div>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-blue-600 uppercase mb-1">AI Improved Version</h4>
                                <div className="p-3 bg-blue-50/50 rounded border border-blue-200 text-sm whitespace-pre-wrap h-48 overflow-y-auto font-sans">
                                    {improvedText}
                                </div>
                            </div>
                        </div>

                        {notes.length > 0 && (
                            <div className="bg-amber-50 border border-amber-200 p-3 rounded text-xs space-y-1">
                                <h5 className="font-bold text-amber-800">AI Notes & Missing Information:</h5>
                                <ul className="list-disc pl-4 space-y-0.5 text-amber-900">
                                    {notes.map((note, idx) => (
                                        <li key={idx}>{note}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-3 border-t">
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="px-4 py-2 border rounded text-sm font-medium text-gray-700 hover:bg-gray-100"
                            >
                                Dismiss
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    onAccept(improvedText);
                                    setModalOpen(false);
                                }}
                                className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700"
                            >
                                Accept Suggestion
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
