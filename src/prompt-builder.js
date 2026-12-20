/** @param {ReadonlyArray<string> | null | undefined} values */
function unique(values) {
  return values
    ? [...new Set(values.map((value) => value.trim()).filter(Boolean))]
    : [];
}

/**
 * @param {string | undefined} context
 * @param {string | undefined} [style]
 */
function buildPrompt(context, style) {
  if (!context) {
    return {
      success: false,
      message:
        'Please provide some context (issue description, page content, or a brief description) to suggest a prompt.',
    };
  }

  const contextText = String(context)
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 1800);
  const styleHint = style
    ? style
    : 'Use the visual style explicitly named in the context';

  const moodMatches = contextText.match(
    /\b(energetic|calm|bold|professional|friendly|playful|urgent|serious|optimistic|cinematic|minimal|premium|trustworthy|innovative)\b/gi,
  );
  const paletteMatches = contextText.match(/#[0-9a-f]{3,8}\b/gi);
  const namedColorMatches = contextText.match(
    /\b(red|orange|yellow|green|blue|cyan|purple|pink|black|white|gray|grey|teal|navy|gold|beige)\b/gi,
  );
  const compositionMatches = contextText.match(
    /\b(close[- ]?up|wide shot|centered|symmetrical|product shot|hero image|panorama|landscape|portrait)\b/gi,
  );
  const quotedTextMatches = contextText.match(
    /[“"]([^”"]{1,80})[”"]|\b(?:text|title|label)\s*[:=]\s*([^,.]{1,80})/gi,
  );

  const moods = unique(moodMatches);
  const colors = unique([
    ...(paletteMatches || []),
    ...(namedColorMatches || []),
  ]);
  const compositions = unique(compositionMatches);
  const requiredText = unique(quotedTextMatches);
  const missing = [];

  if (!moods.length) missing.push('mood');
  if (!colors.length) missing.push('brand colors');
  if (!compositions.length) missing.push('composition');
  if (!requiredText.length) missing.push('required text');

  const promptParts = [
    `Create a visual based on this Atlassian work context: ${contextText}`,
    `Style: ${styleHint}.`,
  ];

  if (moods.length) promptParts.push(`Mood: ${moods.join(', ')}.`);
  if (colors.length) {
    promptParts.push(`Use this palette when applicable: ${colors.join(', ')}.`);
  }
  if (compositions.length) {
    promptParts.push(`Composition: ${compositions.join(', ')}.`);
  }
  if (requiredText.length) {
    promptParts.push(
      `Preserve this required text exactly: ${requiredText.join(', ')}.`,
    );
  }

  promptParts.push(
    'Do not invent brand names, colors, logos, people, labels, or text that are not present in the context.',
  );

  const suggestedPrompt = promptParts.join(' ');

  return {
    success: true,
    missing,
    suggestedPrompt,
    message: `**Suggested visual brief:**\n\n${suggestedPrompt}\n\n${missing.length ? `**Needs confirmation:** ${missing.join(', ')}.` : '**Brief is complete from the available context.**'}\n\nPlease confirm or modify this prompt before generation.`,
  };
}

// ESM exports for Forge bundler
export default { buildPrompt };
export { buildPrompt };
