// Optional: writes a brand-new story with Claude. Needs `ant auth login` or ANTHROPIC_API_KEY on this computer.
import Anthropic from '@anthropic-ai/sdk';
import { aiShape, storyPrompt } from '../public/js/prompt.js';

export async function writeStory({ idea, scenes, previous }) {
  let client;
  try { client = new Anthropic(); } catch { throw new Error(NO_LOGIN); }
  try {
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-5',
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: aiShape } },
      messages: [{ role: 'user', content: storyPrompt({ idea, scenes, previous }) }],
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw new Error('AI មិនព្រមសរសេររឿងនេះទេ។ សូមកែគំនិតរឿង។');
    if (msg.stop_reason === 'max_tokens') throw new Error('រឿងវែងពេក។ សូមបន្ថយចំនួនឈុត។');
    return JSON.parse(msg.content.filter(b => b.type === 'text').map(b => b.text).join(''));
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
