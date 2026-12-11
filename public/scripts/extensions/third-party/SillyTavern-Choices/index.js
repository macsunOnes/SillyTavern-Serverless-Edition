import { SlashCommandParser } from '../../../slash-commands/SlashCommandParser.js';
import { SlashCommand } from '../../../slash-commands/SlashCommand.js';
import { ARGUMENT_TYPE, SlashCommandArgument } from '../../../slash-commands/SlashCommandArgument.js';

const MODULE_NAME = 'sillytavern_choices';
const EXTENSION_NAME = 'SillyTavern - Choices!';
const STORAGE_KEY = 'st_choices';

let isGenerating = false;

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const defaultSettings = Object.freeze({
    enabled: true,
    llm_prompt: `[System: Pause roleplay. Output ONLY {{suggestionNumber}} story beat suggestions, one per line, each wrapped in backticks. No other text, no numbering, no labels. Format exactly like this: \`Suggestion text goes here.\` \`Another suggestion text here.\` Each suggestion should be a single sentence from {{user}}'s perspective. Vary the tone: build on the latest reply: name an unresolved clue, object, decision, or obstacle and suggest different concrete steps the player could take. Avoid repeating attempted actions and do not invent player memories or decide how other characters respond. Any response that does not follow this exact format will be discarded.]`,
    llm_prompt_impersonate: '`{{suggestionText}}`',
    apply_wi_an: true,
    num_responses: 5,
    response_length: 500,
});

function loadSettings() {
    const { extensionSettings } = SillyTavern.getContext();
    const { lodash } = SillyTavern.libs;
    extensionSettings[MODULE_NAME] = lodash.merge(
        structuredClone(defaultSettings),
        extensionSettings[MODULE_NAME],
    );
}

function getSettings() {
    return SillyTavern.getContext().extensionSettings[MODULE_NAME];
}

function saveSettings() {
    SillyTavern.getContext().saveSettingsDebounced();
}

// ---------------------------------------------------------------------------
// Persistence — chatMetadata + saveMetadata()
//
// Never cache chatMetadata — re-fetch from getContext() every call.
// Structure: chatMetadata[STORAGE_KEY] = { "<msgIndex>": ["choice1", ...] }
// ---------------------------------------------------------------------------

async function saveChoicesForMessage(messageIndex, choices) {
    const { chatMetadata, saveMetadata } = SillyTavern.getContext();

    if (!chatMetadata[STORAGE_KEY]) {
        chatMetadata[STORAGE_KEY] = {};
    }
    chatMetadata[STORAGE_KEY][String(messageIndex)] = choices;

    await saveMetadata();
}

async function clearChoicesForMessage(messageIndex) {
    const { chatMetadata, saveMetadata } = SillyTavern.getContext();
    const store = chatMetadata[STORAGE_KEY];

    if (store?.[String(messageIndex)] !== undefined) {
        delete store[String(messageIndex)];
        await saveMetadata();
        console.log(`[${EXTENSION_NAME}] 🗑 Cleared choices for message ${messageIndex}`);
    }
}

// ---------------------------------------------------------------------------
// DOM helpers
// ---------------------------------------------------------------------------

function waitForMessageElement(mesid, maxWaitMs = 3000) {
    return new Promise((resolve) => {
        const INTERVAL = 100;
        let elapsed = 0;
        const check = () => {
            if ($(`.mes[mesid="${mesid}"]`).length) {
                resolve(true);
            } else if (elapsed >= maxWaitMs) {
                console.warn(`[${EXTENSION_NAME}] ⚠ Timed out waiting for mesid=${mesid}`);
                resolve(false);
            } else {
                elapsed += INTERVAL;
                setTimeout(check, INTERVAL);
            }
        };
        check();
    });
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

async function renderSuggestions(choices, messageIndex, skipSave = false) {
    if (!skipSave) {
        const { chatMetadata } = SillyTavern.getContext();
        await saveChoicesForMessage(messageIndex, choices);
        if (SillyTavern.getContext().chatMetadata !== chatMetadata) return;
    }

    const $message = $(`.mes[mesid="${messageIndex}"]`);
    if (!$message.length) {
        console.error(`[${EXTENSION_NAME}] ❌ renderSuggestions: could not find mesid=${messageIndex}`);
        return;
    }

    $message.find('.st-choices-container').remove();
    const $container = $('<div class="st-choices-container"></div>');

    choices.forEach((text, index) => {
        $('<button class="st-choices-btn menu_button"></button>')
            .text(`${index + 1}. ${text}`)
            .on('click', () => handleChoiceClick(messageIndex, text))
            .appendTo($container);
    });

    $('<button class="st-choices-regen menu_button interactable" tabindex="0" role="button">↻ Regenerate Suggestions</button>')
        .on('click', async () => {
            await clearChoicesForMessage(messageIndex);
            $message.find('.st-choices-container').remove();
            await generateSuggestions();
        })
        .appendTo($container);

    $message.find('.mes_text').after($container);
    console.log(`[${EXTENSION_NAME}] ✅ Rendered ${choices.length} choices on message ${messageIndex}`);
}

function renderFallbackButton(messageIndex) {
    const $message = $(`.mes[mesid="${messageIndex}"]`);
    if (!$message.length) {
        console.error(`[${EXTENSION_NAME}] ❌ renderFallbackButton: could not find mesid=${messageIndex}`);
        return;
    }

    // Remove any existing choices for this message
    $message.find('.st-choices-container').remove();

    const $container = $('<div class="st-choices-container"></div>');

    // Fallback button for manual retry
    $('<button class="st-choices-regen menu_button interactable" tabindex="0" role="button">⚡ Generate Suggestions</button>')
        .on('click', async () => {
            console.log(`[${EXTENSION_NAME}] ⚡ Fallback button clicked for message ${messageIndex}`);
            $message.find('.st-choices-container').remove();
            await generateSuggestions();
        })
        .appendTo($container);

    $message.find('.mes_text').after($container);
    console.log(`[${EXTENSION_NAME}] ✅ Rendered fallback button on message ${messageIndex}`);
}

async function restoreAllChoices() {
    const { chat, chatMetadata } = SillyTavern.getContext();
    const lastIndex = chat.length - 1;
    const lastMessage = chat[lastIndex];
    if (!getSettings().enabled || !lastMessage || lastMessage.is_user) return;

    const choices = chatMetadata[STORAGE_KEY]?.[String(lastIndex)];
    if (!await waitForMessageElement(lastIndex)) return;
    const current = SillyTavern.getContext();
    if (current.chatMetadata !== chatMetadata || current.chat.at(-1) !== lastMessage) return;

    if (Array.isArray(choices) && choices.length) {
        await renderSuggestions(choices, lastIndex, true);
    } else {
        renderFallbackButton(lastIndex);
    }
}

// ---------------------------------------------------------------------------
// Click handler
// ---------------------------------------------------------------------------

async function handleChoiceClick(messageIndex, choiceText) {
    if (SillyTavern.getContext().chat.length - 1 !== messageIndex) return;

    const prompt = getSettings().llm_prompt_impersonate
        .replace('{{suggestionText}}', () => choiceText);

    $('#send_textarea').val(prompt).trigger('input');
    $('#send_but').trigger('click');
}

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

async function generateSuggestions() {
    if (isGenerating) return;
    isGenerating = true;

    try {
        const { chat, chatMetadata, generateQuietPrompt } = SillyTavern.getContext();
        const settings = getSettings();

        const message = chat.at(-1);
        const messageIndex = chat.length - 1;
        const messageText = message?.mes;
        const swipeId = message?.swipe_id;
        if (!settings.enabled || !message || message.is_user) return;

        const quietPrompt = settings.llm_prompt
            .replace('{{suggestionNumber}}', settings.num_responses);

        const response = await generateQuietPrompt({
            quietPrompt,
            skipWIAN: !settings.apply_wi_an,
            responseLength: Number(settings.response_length),
        });

        const current = SillyTavern.getContext();
        if (current.chatMetadata !== chatMetadata || current.chat.at(-1) !== message
            || message.mes !== messageText || message.swipe_id !== swipeId) return;

        if (!response) {
            console.warn(`[${EXTENSION_NAME}] ⚠ Empty response from generateQuietPrompt`);
            renderFallbackButton(messageIndex);
            return;
        }

        const choices = [...new Set(parseSuggestions(response))].slice(0, settings.num_responses);
        if (!choices.length) {
            renderFallbackButton(messageIndex);
            return;
        }

        await renderSuggestions(choices, messageIndex);
    } catch (err) {
        console.error(`[${EXTENSION_NAME}] ❌ generateSuggestions error:`, err?.name);
    } finally {
        isGenerating = false;
    }
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

function parseSuggestions(response) {
    const strategies = [
        // <suggestion_1>text</suggestion_1>
        () => [...response.matchAll(/<suggestion_\d+>([\s\S]*?)<\/suggestion_\d+>/g)].map(m => m[1].trim()),
        // <option_1>text</option_1> or <choice_1>text</choice_1>
        () => [...response.matchAll(/<(?:option|choice)_\d+>([\s\S]*?)<\/(?:option|choice)_\d+>/g)].map(m => m[1].trim()),
        // `text`  ← confirmed format used by this LLM
        () => [...response.matchAll(/`([^`\n]+)`/g)].map(m => m[1].trim()),
        // "text"  (quote-wrapped full lines)
        () => [...response.matchAll(/^"([^"]+)"$/gm)].map(m => m[1].trim()),
        // 1. text  or  1) text
        () => [...response.matchAll(/^\d+[.)]\s+(.+)$/gm)].map(m => m[1].trim()),
        // - text  or  * text
        () => [...response.matchAll(/^[-*]\s+(.+)$/gm)].map(m => m[1].trim()),
    ];

    for (const strategy of strategies) {
        try {
            const results = strategy().filter(s => s.length > 0);
            if (results.length) {
                return results;
            }
        } catch (_) { /* try next */ }
    }

    console.log(`[${EXTENSION_NAME}] Parsed suggestions: []`);
    return [];
}

// ---------------------------------------------------------------------------
// Settings UI
// ---------------------------------------------------------------------------

function renderSettings() {
    const settings = getSettings();

    const html = `
        <div class="cyoa-settings">
            <div class="inline-drawer">
                <div class="inline-drawer-toggle inline-drawer-header">
                    <b>${EXTENSION_NAME}</b>
                    <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
                </div>
                <div class="inline-drawer-content">
                    <div class="cyoa-settings-content">
                        <label class="checkbox_label">
                            <input type="checkbox" id="${MODULE_NAME}_enabled" ${settings.enabled ? 'checked' : ''}>
                            <span>Enable ${EXTENSION_NAME}</span>
                        </label>
                        <div class="cyoa-setting-group">
                            <label for="${MODULE_NAME}_num_responses">
                                Number of Suggestions: <span id="${MODULE_NAME}_num_responses_value">${settings.num_responses}</span>
                            </label>
                            <input type="range" id="${MODULE_NAME}_num_responses" min="1" max="5" value="${settings.num_responses}">
                        </div>
                        <div class="cyoa-setting-group">
                            <label for="${MODULE_NAME}_llm_prompt">LLM Prompt:</label>
                            <textarea id="${MODULE_NAME}_llm_prompt" rows="10"></textarea>
                        </div>
                        <div class="cyoa-setting-group">
                            <label for="${MODULE_NAME}_llm_prompt_impersonate">Impersonation Prompt:</label>
                            <textarea id="${MODULE_NAME}_llm_prompt_impersonate" rows="5"></textarea>
                        </div>
                        <div class="cyoa-setting-group">
                            <label class="checkbox_label">
                                <input type="checkbox" id="${MODULE_NAME}_apply_wi_an" ${settings.apply_wi_an ? 'checked' : ''}>
                                <span>Apply World Info / Author's Note</span>
                            </label>
                        </div>
                        <div class="cyoa-setting-group">
                            <label for="${MODULE_NAME}_response_length">
                                Response Length: <span id="${MODULE_NAME}_response_length_value">${settings.response_length}</span>
                            </label>
                            <input type="range" id="${MODULE_NAME}_response_length" min="100" max="2000" step="50" value="${settings.response_length}">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    $('#extensions_settings').append(html);

    $(`#${MODULE_NAME}_llm_prompt`).val(settings.llm_prompt);
    $(`#${MODULE_NAME}_llm_prompt_impersonate`).val(settings.llm_prompt_impersonate);

    $(`#${MODULE_NAME}_enabled`).on('change', function () {
        getSettings().enabled = $(this).prop('checked');
        saveSettings();
    });
    $(`#${MODULE_NAME}_num_responses`).on('input', function () {
        getSettings().num_responses = parseInt($(this).val());
        $(`#${MODULE_NAME}_num_responses_value`).text(getSettings().num_responses);
        saveSettings();
    });
    $(`#${MODULE_NAME}_llm_prompt`).on('input', function () {
        getSettings().llm_prompt = $(this).val();
        saveSettings();
    });
    $(`#${MODULE_NAME}_llm_prompt_impersonate`).on('input', function () {
        getSettings().llm_prompt_impersonate = $(this).val();
        saveSettings();
    });
    $(`#${MODULE_NAME}_apply_wi_an`).on('change', function () {
        getSettings().apply_wi_an = $(this).prop('checked');
        saveSettings();
    });
    $(`#${MODULE_NAME}_response_length`).on('input', function () {
        getSettings().response_length = parseInt($(this).val());
        $(`#${MODULE_NAME}_response_length_value`).text(getSettings().response_length);
        saveSettings();
    });
}

// ---------------------------------------------------------------------------
// Slash command
// ---------------------------------------------------------------------------

SlashCommandParser.addCommandObject(SlashCommand.fromProps({
    name: 'cyoa',
    callback: () => { generateSuggestions(); return ''; },
    helpString: 'Manually trigger CYOA story suggestions.',
}));

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------

$(document).ready(async function () {
    console.log(`[${EXTENSION_NAME}] Initializing...`);

    loadSettings();
    renderSettings();

    const { eventSource, eventTypes } = SillyTavern.getContext();

    // CHAT_CHANGED: restore persisted choices. Fires before DOM is ready, so we poll.
    eventSource.on(eventTypes.CHAT_CHANGED, () => {
        console.log(`[${EXTENSION_NAME}] 🔔 CHAT_CHANGED`);
        restoreAllChoices();
    });

    // CHARACTER_MESSAGE_RENDERED: fires after the AI message is in the DOM.
    // Confirmed working: eventTypes.CHARACTER_MESSAGE_RENDERED = 'character_message_rendered'
    eventSource.on(eventTypes.CHARACTER_MESSAGE_RENDERED, (messageIndex) => {
        console.log(`[${EXTENSION_NAME}] 🔔 CHARACTER_MESSAGE_RENDERED index=${messageIndex}`);
        generateSuggestions();
    });

    // KEY FIX: use USER_MESSAGE_RENDERED instead of GENERATION_STARTED.
    //
    // GENERATION_STARTED fires for ALL generations including our own generateQuietPrompt,
    // which was deleting the choices we just saved before the chat could be written to disk.
    //
    // USER_MESSAGE_RENDERED only fires when the user sends a real message, so it correctly
    // clears old choices only when the user has actually moved the story forward.
    eventSource.on(eventTypes.USER_MESSAGE_RENDERED, async () => {
        console.log(`[${EXTENSION_NAME}] 🔔 USER_MESSAGE_RENDERED — clearing old choices`);
        const { chat } = SillyTavern.getContext();
        $('.st-choices-container').remove();

        // Walk back to find the last AI message before the one just sent
        for (let i = chat.length - 1; i >= 0; i--) {
            if (!chat[i].is_user) {
                await clearChoicesForMessage(i);
                break;
            }
        }
    });

    // MESSAGE_SWIPED: user is regenerating — old choices are stale
    eventSource.on(eventTypes.MESSAGE_SWIPED, async (messageIndex) => {
        console.log(`[${EXTENSION_NAME}] 🔔 MESSAGE_SWIPED index=${messageIndex}`);
        $('.st-choices-container').remove();
        await clearChoicesForMessage(messageIndex);
    });

    console.log(`[${EXTENSION_NAME}] ✅ Initialized`);
});
