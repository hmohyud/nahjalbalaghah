'use client';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2, NotebookPen } from 'lucide-react';
import { useAuth } from '@/app/components/auth/auth-provider';
import { NOT_ANSWERED, deleteAllNotes, watchAllNotes, type Note, type NotesStatus } from '@/app/components/notes/notes-store';
import { isLoadFailure } from '@/lib/firebase';
import { ClosestNote, Marked } from '@/app/components/marked';
import { StarGlyph } from '@/app/components/ornaments';
import { filterByWords, type Found } from '@/app/utils/word-filter';
import Goldwork from '@/app/components/goldwork';

const textHref = (note: Note, paragraph?: string | null) => {
  const params = new URLSearchParams();
  if (note.edition) params.set('edition', note.edition);
  if (paragraph) params.set('highlightRef', paragraph);
  const qs = params.toString();
  return `/content/details/${note.docType}/${note.postId}${qs ? `?${qs}` : ''}`;
};

/** At the foot of the page: deletes the reader's account and every note, after asking */
function AccountDeletion({
  noteCount,
  onRunning,
  onDone,
  onFailed,
}: {
  noteCount: number | null;
  onRunning: () => void;
  onDone: () => void;
  onFailed: () => void;
}) {
  const { user, deleteAccount, signOut, openSignIn } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signInAgain, setSignInAgain] = useState(false);
  const startButton = useRef<HTMLButtonElement | null>(null);
  const keepButton = useRef<HTMLButtonElement | null>(null);
  // Focus follows the question as it opens and closes
  const refocus = useRef<'start' | 'keep' | null>(null);
  const id = useId();

  useEffect(() => {
    const target = refocus.current === 'keep' ? keepButton.current : refocus.current === 'start' ? startButton.current : null;
    if (!target) return;
    refocus.current = null;
    target.focus();
  }, [confirming]);

  if (!user) return null;

  const ask = () => {
    refocus.current = 'keep';
    setError(null);
    setSignInAgain(false);
    setConfirming(true);
  };

  const keep = () => {
    if (busy) return;
    refocus.current = 'start';
    setConfirming(false);
  };

  const run = async () => {
    if (busy) return;
    const uid = user.uid;
    const progress = { notesDeleted: false };
    setBusy(true);
    setError(null);
    setSignInAgain(false);
    onRunning();
    try {
      // The notes first (only the reader can delete them), then the account
      await deleteAccount(async () => {
        await deleteAllNotes(uid);
        progress.notesDeleted = true;
      });
      onDone();
    } catch (err) {
      console.error('Error deleting the account:', err);
      onFailed();
      const code = (err as { code?: string })?.code;
      if (code === 'auth/requires-recent-login') {
        setSignInAgain(true);
        setError(progress.notesDeleted
          ? 'Your notes are deleted. To delete the account as well, Firebase needs you to have signed in within the last few minutes: sign in again, then come back here.'
          : 'For your security, Firebase deletes an account only within a few minutes of signing in. Sign in again, then come back here. Nothing has been deleted.');
      } else {
        setError(progress.notesDeleted
          ? 'Your notes are deleted, but the account couldn’t be. Please try again.'
          : 'Your account couldn’t be deleted. Check your connection and try again.');
      }
      setBusy(false);
    }
  };

  const what = noteCount === 1 ? 'your note' : noteCount ? `all ${noteCount} of your notes` : 'all of your notes';

  return (
    <section className="my-notes__account" aria-labelledby={`${id}title`}>
      <h2 id={`${id}title`} className="my-notes__account-title">Delete your account</h2>
      <p className="my-notes__account-text">
        This deletes your account and every note you’ve written, on every device. It can’t be undone.
      </p>
      {confirming ? (
        <div
          className="my-notes__confirm"
          onKeyDown={e => {
            if (e.key === 'Escape') keep();
          }}
        >
          <p>Delete your account and {what}?</p>
          {/* Not disabled while working, so it keeps keyboard focus */}
          <button type="button" className="my-notes__danger" onClick={run} aria-disabled={busy}>
            {busy && <Loader2 className="my-notes__spinner" aria-hidden="true" />} Delete everything
          </button>
          <button ref={keepButton} type="button" className="my-notes__keep" onClick={keep} disabled={busy}>
            Keep my account
          </button>
        </div>
      ) : (
        <button ref={startButton} type="button" className="my-notes__delete" onClick={ask}>
          Delete my account
        </button>
      )}
      {error && (
        <div className="my-notes__account-error" role="alert">
          <p>{error}</p>
          {signInAgain && (
            <button
              type="button"
              className="my-notes__sign-in"
              onClick={async () => {
                await signOut().catch(err => console.error('Error signing out:', err));
                openSignIn();
              }}
            >
              Sign in again
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** /notes: every note the reader has written, grouped by text, most recently edited first */
export default function NotesContent() {
  const { enabled, configured, loading: authLoading, user, startAuth, openSignIn } = useAuth();
  const uid = user?.uid ?? null;
  const [notes, setNotes] = useState<Note[] | null>(null);
  // Until the server answers, the notes are the ones kept in this browser: some, all or none of them
  const [status, setStatus] = useState<NotesStatus>(NOT_ANSWERED);
  // 'reload' when the code for notes didn't download, which only a reload fixes
  const [error, setError] = useState<false | true | 'reload'>(false);
  const [filter, setFilter] = useState('');
  // Deleting the account signs the reader out on the way; this says what happened instead of "Sign in"
  const [deletion, setDeletion] = useState<'none' | 'running' | 'done'>('none');
  const deletedRef = useRef<HTMLParagraphElement | null>(null);

  // This page is for notes, so sign-in loads here even for readers not signed in on this device
  useEffect(() => {
    startAuth();
  }, [startAuth]);

  // The section that had focus is gone; the message takes it
  useEffect(() => {
    if (deletion === 'done' && !uid) deletedRef.current?.focus();
  }, [deletion, uid]);

  // Someone signing in afterwards sees their own notes, not the message
  useEffect(() => {
    if (uid) setDeletion(current => (current === 'done' ? 'none' : current));
  }, [uid]);

  // Notes that couldn't load (say, offline) are tried again when the connection is back
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!error) return;
    const retry = () => setAttempt(n => n + 1);
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [error]);

  useEffect(() => {
    setNotes(null);
    setStatus(NOT_ANSWERED);
    setError(false);
    if (!uid || !configured) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    watchAllNotes(uid, (next, nextStatus) => {
      if (cancelled) return;
      setNotes(next);
      setStatus(nextStatus);
    }, err => {
      console.error('Error loading notes:', err);
      if (!cancelled) setError(true);
    })
      .then(unsubscribe => { if (cancelled) unsubscribe(); else stop = unsubscribe; })
      .catch(err => { console.error(err); if (!cancelled) setError(isLoadFailure(err) ? 'reload' : true); });
    return () => { cancelled = true; stop?.(); };
  }, [uid, configured, attempt]);

  const found = useMemo(
    () => filterByWords(notes || [], filter, ({ docTitle, body }) => ({ names: [docTitle], texts: [body] })),
    [notes, filter],
  );
  const groups = useMemo(() => {
    const byText = new Map<string, Found<Note>[]>();
    for (const one of found) byText.set(one.item.docKey, [...(byText.get(one.item.docKey) ?? []), one]);
    return Array.from(byText.values());
  }, [found]);

  let body: React.ReactNode;
  if (deletion !== 'none' && !user) {
    body = deletion === 'done' ? (
      <p ref={deletedRef} tabIndex={-1} className="my-notes__message" role="status">
        Your account and all of your notes have been deleted.
      </p>
    ) : (
      <p className="my-notes__message"><Loader2 className="my-notes__spinner" aria-hidden="true" /> Deleting your account…</p>
    );
  } else if (!enabled) {
    body = <p className="my-notes__message">Notes aren’t available on this site yet.</p>;
  } else if (authLoading) {
    body = <p className="my-notes__message"><Loader2 className="my-notes__spinner" aria-hidden="true" /> Checking whether you’re signed in…</p>;
  } else if (!user) {
    body = (
      <div className="my-notes__message">
        <p>Sign in to see your notes. You can keep notes on any oration, letter or saying, and on any of their paragraphs.</p>
        <button type="button" className="my-notes__sign-in" onClick={openSignIn}>Sign in</button>
      </div>
    );
  } else if (error) {
    body = (
      <p className="my-notes__message">
        {error === 'reload' ? 'Your notes couldn’t load. Please reload the page.' : 'Your notes couldn’t be loaded. Please try again later.'}
      </p>
    );
  } else if (!notes || (notes.length === 0 && !status.complete && !status.unreachable)) {
    // Until the server answers, an empty list may only mean the notes aren't in this browser
    body = <p className="my-notes__message"><Loader2 className="my-notes__spinner" aria-hidden="true" /> Loading your notes…</p>;
  } else if (notes.length === 0) {
    body = status.complete ? (
      <div className="my-notes__message">
        <NotebookPen className="my-notes__empty-icon" aria-hidden="true" />
        <p>No notes yet. Open any oration, letter or saying and choose Notes, or the note button beside a paragraph.</p>
        <Link href="/orations" className="my-notes__sign-in">Start reading</Link>
      </div>
    ) : (
      <p className="my-notes__message">Your notes can’t be reached right now. They’ll appear when you’re back online.</p>
    );
  } else {
    body = (
      <>
        <input
          type="search"
          className="my-notes__filter"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          placeholder="Find in your notes"
          aria-label="Find in your notes"
          dir="auto"
        />
        <ClosestNote query={filter} found={found} />
        {groups.length === 0 ? (
          <p className="my-notes__message">No notes match “{filter}”.</p>
        ) : (
          <div className="my-notes__groups">
            {groups.map(list => {
              const first = list[0].item;
              return (
                <section key={first.docKey} className="my-notes__group">
                  <Link href={textHref(first)} className="my-notes__text">
                    <span className="my-notes__text-title"><Marked text={first.docTitle} found={list[0]} /></span>
                    <span className="my-notes__text-go">Open <ArrowRight aria-hidden="true" /></span>
                  </Link>
                  <ul className="my-notes__list">
                    {list.map(({ item: note }, i) => (
                      <li key={note.id} className="my-notes__note">
                        {note.paragraph ? (
                          <Link href={textHref(note, note.paragraph)} className="my-notes__para">¶ {note.paragraph}</Link>
                        ) : (
                          <span className="my-notes__para my-notes__para--whole">Whole text</span>
                        )}
                        <p className="my-notes__body" dir="auto"><Marked text={note.body} found={list[i]} /></p>
                        <span className="my-notes__date">
                          {(note.updatedAt ?? note.createdAt)?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) ?? 'Just now'}
                          {note.edition ? ` · ${note.edition}` : ''}
                          {note.pending && <>{' · '}<span className="my-notes__pending">Not synced yet</span></>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="my-notes goldwork-host">
      {/* "A wise man's heart is a vault for his secrets" (Saying 2) */}
      <Goldwork className="goldwork--casket" />
      <header className="my-notes__hero">
        <p className="my-notes__eyebrow">Your notes</p>
        <h1 className="my-notes__title">My notes</h1>
        <div className="my-notes__ornament" aria-hidden="true">
          <span /><StarGlyph className="my-notes__star" /><span />
        </div>
        {user && notes && notes.length > 0 && (status.complete || status.unreachable) && (
          <p className="my-notes__lead">
            {status.complete ? (
              <>
                {notes.length} note{notes.length === 1 ? '' : 's'} on {new Set(notes.map(n => n.docKey)).size} text{new Set(notes.map(n => n.docKey)).size === 1 ? '' : 's'}. Only you can see them.
              </>
            ) : (
              // Only the notes kept in this browser are listed, so they aren't counted
              'Your notes can’t be reached right now, so some may be missing until you’re back online.'
            )}
          </p>
        )}
      </header>
      <div className="my-notes__body-wrap">
        {body}
        {user && (
          <AccountDeletion
            // Counted only once the server has answered
            noteCount={status.complete ? notes?.length ?? null : null}
            onRunning={() => setDeletion('running')}
            onDone={() => setDeletion('done')}
            onFailed={() => setDeletion('none')}
          />
        )}
      </div>
    </div>
  );
}
