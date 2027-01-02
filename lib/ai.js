// Optional: writes a brand-new story with Claude. Needs `ant auth login` or ANTHROPIC_API_KEY on this computer.
import Anthropic from '@anthropic-ai/sdk';
import { aiShape, storyPrompt } from '../public/js/prompt.js';
import { STORY_BATCH_SIZE, MAX_STORY_SCENES, createBatchId, loadBatchState, saveBatchState, deleteBatchState, buildBatchHandoff } from './story-batches.js';

export async function writeStory({ idea, scenes, previous, batchId = null, _callOverride = null }) {
  let client = null;
  if (!_callOverride) {
    try { client = new Anthropic(); } catch { throw new Error(NO_LOGIN); }
  }
  const askClaude = async prompt => {
    if (_callOverride) return _callOverride(prompt);
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-5',
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: aiShape } },
      messages: [{ role: 'user', content: prompt }],
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw new Error('AI មិនព្រមសរសេររឿងនេះទេ។ សូមកែគំនិតរឿង។');
    if (msg.stop_reason === 'max_tokens') throw new Error('រឿងវែងពេក។ សូមបន្ថយចំនួនឈុត។');
    return JSON.parse(msg.content.filter(b => b.type === 'text').map(b => b.text).join(''));
  };

  try {
    const totalTarget = Math.max(4, Math.min(MAX_STORY_SCENES, Number(scenes) || 10));
    if (totalTarget <= STORY_BATCH_SIZE && !batchId) {
      return await askClaude(storyPrompt({ idea, scenes: totalTarget, previous }));
    }
    const activeBatchId = batchId || createBatchId('claude');
    const resumed = loadBatchState(activeBatchId);
    const accScenes = resumed ? [...resumed.scenes] : [];
    let accCast = resumed?.cast || [];
    let titleKm = resumed?.title_km || '';
    let titleEn = resumed?.title_en || '';
    const totalBatches = Math.ceil(totalTarget / STORY_BATCH_SIZE);
    let completedBatches = resumed?.completedBatches || 0;
    while (accScenes.length < totalTarget) {
      const remaining = totalTarget - accScenes.length;
      const chunkSize = Math.min(STORY_BATCH_SIZE, remaining);
      const handoffPrev = accScenes.length ? buildBatchHandoff({ titleKm, titleEn, cast: accCast, scenes: accScenes }) : previous;
      const batchNote = accScenes.length ? `\n\nBATCH CONTINUATION (${completedBatches + 1}/${totalBatches}): Summary: ${handoffPrev.batchSummary}. Last lines: ${(handoffPrev.lastLines || []).join(' | ')}. Continue cleanly.` : '';
      const part = await askClaude(storyPrompt({ idea, scenes: chunkSize, previous: handoffPrev }) + batchNote);
      if (!titleKm) titleKm = part.title_km || '';
      if (!titleEn) titleEn = part.title_en || '';
      if (!accCast.length && Array.isArray(part.cast)) accCast = part.cast;
      accScenes.push(...(part.scenes || []).slice(0, remaining));
      completedBatches++;
      saveBatchState(activeBatchId, { title_km: titleKm, title_en: titleEn, cast: accCast, scenes: accScenes, completedBatches, totalBatches, targetScenes: totalTarget });
    }
    deleteBatchState(activeBatchId);
    return { title_km: titleKm, title_en: titleEn, cast: accCast, scenes: accScenes, batchId: activeBatchId, completedBatches, totalBatches };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error(NO_LOGIN);
    if (e instanceof Anthropic.RateLimitError) throw new Error('AI រវល់ពេក។ សូមរង់ចាំបន្តិច រួចព្យាយាមម្តងទៀត។');
    if (e instanceof Anthropic.APIConnectionError) throw new Error('ភ្ជាប់ទៅ AI មិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត។');
    if (e instanceof Anthropic.APIError) throw new Error(`AI មានបញ្ហា (${e.status})៖ ${e.message}`);
    if (/auth|api.?key|credential/i.test(e.message)) throw new Error(NO_LOGIN);
    throw e;
  }
}
const NO_LOGIN = 'មិនទាន់ភ្ជាប់គណនី Claude API នៅលើម៉ាស៊ីននេះទេ។ សូមប្រើវិធី "ចម្លង Prompt" ខាងក្រោម ឬ run: ant auth login';
