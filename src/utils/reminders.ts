/**
 * Sending the grocery list to Apple Reminders.
 *
 * A web page can't write to Reminders, so the list goes through a shortcut
 * the shopper sets up once in Apple's Shortcuts app. The page opens a
 * shortcuts:// link that runs it with the list as text, one item per line;
 * the shortcut adds each line to a Reminders list. The link opens an app on
 * the same device; after that the list is the shortcut's to handle, and
 * Reminders may sync it through iCloud. The app says so next to the button.
 */

/** The shortcut's name. The setup steps tell the shopper to use exactly this. */
export const SHORTCUT_NAME = 'Add to Groceries';

/** The Reminders list the setup steps suggest. Any list works. */
export const REMINDERS_LIST = 'Groceries';

/** The lines as reminders: each on one line, blanks dropped. Count these, so the button's number is what gets sent. */
export function reminderLines(lines: string[]): string[] {
  return lines.map(line => wellFormed(line).replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** The link that runs the shortcut with these lines, one reminder each. */
export function remindersShortcutUrl(lines: string[]): string {
  const text = reminderLines(lines).join('\n');
  return `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}&input=text&text=${encodeURIComponent(text)}`;
}

/** Replaces a lone surrogate, which encodeURIComponent would throw on, with U+FFFD. */
function wellFormed(text: string): string {
  return text.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD');
}

/**
 * True on an iPhone, iPad or Mac. An iPad reports itself as a Mac, which is
 * fine here. Known gap: Macs before macOS 12 have no Shortcuts, but every Mac
 * reports 10_15_7, so they can't be told apart; the setup sheet covers it.
 */
export function hasAppleShortcuts(userAgent: string = navigator.userAgent): boolean {
  return /iPhone|iPad|iPod|Macintosh/.test(userAgent);
}
