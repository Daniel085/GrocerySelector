import { useState } from 'react';
import { REMINDERS_LIST, SHORTCUT_NAME, reminderLines, remindersShortcutUrl } from '../utils/reminders';
import { Notice, Sheet } from './ui';
import { buttonClass } from './buttonClass';

/** Set once the shopper says the shortcut exists, so later taps send straight away. */
const STORAGE_KEY = 'groceryselector.remindersShortcut.v1';

function shortcutIsSetUp(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'ready';
  } catch {
    return false;
  }
}

interface SendToRemindersProps {
  /** Lines to send, one reminder each: "2 lb ground beef". */
  lines: string[];
}

/**
 * Sends the list to Apple Reminders through a shortcut the shopper makes
 * once. The first tap shows how to make it; after that a tap sends.
 */
export function SendToReminders(props: SendToRemindersProps) {
  const lines = reminderLines(props.lines);
  const [ready, setReady] = useState(shortcutIsSetUp);
  const [open, setOpen] = useState(false);
  const count = `${lines.length} item${lines.length === 1 ? '' : 's'}`;

  const send = () => {
    window.location.href = remindersShortcutUrl(lines);
  };

  const sendAfterSetup = () => {
    try {
      localStorage.setItem(STORAGE_KEY, 'ready');
    } catch {
      // Private mode: the steps show again next visit.
    }
    setReady(true);
    setOpen(false);
    send();
  };

  if (lines.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <button onClick={ready ? send : () => setOpen(true)} className={buttonClass.small}>
          Add {count} to Reminders
        </button>
        {ready && (
          <button onClick={() => setOpen(true)} className={buttonClass.quiet}>
            How this works
          </button>
        )}
        <p className="basis-full text-caption text-muted">Goes to your shortcut in the Shortcuts app; Reminders may sync it through iCloud.</p>
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        eyebrow={ready ? 'How it works' : 'One-time setup'}
        title="Send your list to Reminders"
        footer={
          <button onClick={sendAfterSetup} className={`${buttonClass.primary} w-full`}>
            {ready ? `Add ${count} to Reminders` : `I've made it: add ${count}`}
          </button>
        }
      >
        <div className="space-y-4">
          <p>
            A web page can't add to Reminders on its own, so this uses a shortcut you make once in Apple's Shortcuts app. Then one tap puts
            each item on your list as its own reminder.
          </p>

          <ol className="list-decimal pl-5 space-y-2">
            <li>
              Open <strong>Shortcuts</strong> and tap <strong>+</strong> to make a new shortcut.
            </li>
            <li>
              Name it <strong>{SHORTCUT_NAME}</strong>, spelled exactly like that.
            </li>
            <li>
              Add the <strong>Split Text</strong> action. Set it to split <strong>Shortcut Input</strong> by <strong>New Lines</strong>.
            </li>
            <li>
              Add <strong>Repeat with Each</strong>, so it repeats with each item of the split text.
            </li>
            <li>
              Inside the repeat, add <strong>Add New Reminder</strong>. Set the reminder to <strong>Repeat Item</strong> and the list to{' '}
              <strong>{REMINDERS_LIST}</strong>, or any list you like.
            </li>
            <li>Tap Done.</li>
          </ol>

          <p className="text-meta text-muted">
            The list goes straight to the Shortcuts app on this device. Shortcuts opens while it runs; come back here when it's done. If
            Reminders syncs with iCloud, the items show up on your other devices too.
          </p>

          <Notice kind="info">
            If Shortcuts says it can't find the shortcut, check that its name is exactly “{SHORTCUT_NAME}”. On a Mac, Shortcuts needs
            macOS 12 or later.
          </Notice>
        </div>
      </Sheet>
    </>
  );
}
