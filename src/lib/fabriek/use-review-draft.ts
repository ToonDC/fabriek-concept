import { useEffect, useRef, useState, useMemo } from "react";

// Tab-scoped recovery only. No raw identifiers, file paths or text in storage.
// This protects against casual inspection, not scripts running in this origin.
const prefix = "fabriek:draft:v1:";
const encoder = new TextEncoder();
function encode(bytes: Uint8Array) {
  let out = "";
  for (const byte of bytes) out += String.fromCharCode(byte);
  return btoa(out);
}
function decode(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

async function entry(location: string) {
  const saved = sessionStorage.getItem(prefix + "key");
  const secret = saved ? decode(saved) : crypto.getRandomValues(new Uint8Array(32));
  if (!saved) sessionStorage.setItem(prefix + "key", encode(secret));
  const key = await crypto.subtle.importKey("raw", secret, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  const hash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", encoder.encode(encode(secret) + location)),
  );
  const id = prefix + encode(hash);
  return {
    async read() {
      const value = sessionStorage.getItem(id);
      if (!value) return;
      const bytes = decode(value);
      const plain = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: hash },
        key,
        bytes.slice(12),
      );
      return new TextDecoder().decode(plain);
    },
    async write(text: string | null) {
      if (text === null) {
        sessionStorage.removeItem(id);
        return;
      }
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: hash },
        key,
        encoder.encode(text),
      );
      const bytes = new Uint8Array(12 + encrypted.byteLength);
      bytes.set(iv);
      bytes.set(new Uint8Array(encrypted), 12);
      sessionStorage.setItem(id, encode(bytes));
    },
  };
}

// Serialize writes with reads and discards so a late encryption cannot restore
// a discarded draft or overwrite more recent input.
let pending = Promise.resolve();
function enqueue(task: () => Promise<void>) {
  pending = pending.then(task).catch(() => {
    /* Private mode / unavailable Web Crypto: keep the input in memory only. */
  });
}

export function useReviewDraft(context: unknown[], initial = "", resume?: string) {
  const location = JSON.stringify(context);
  const [value, setValue] = useState(resume ?? initial);
  // Lazily derive the storage key once per input, never during server rendering.
  const getEntry = useMemo(() => {
    let cached: ReturnType<typeof entry> | undefined;
    return () => (cached ??= entry(location));
  }, [location]);
  const previous = useRef(getEntry);
  const generation = useRef(0);
  const latest = useRef<string | null>(resume ?? null);
  useEffect(() => {
    let active = true;
    const old = previous.current;
    previous.current = getEntry;
    const moving = old !== getEntry && latest.current !== null;
    const draft = latest.current;
    const request = generation.current;
    enqueue(async () => {
      const current = await getEntry();
      if (moving) {
        await current.write(draft);
        await (await old()).write(null);
      } else {
        const restored = await current.read();
        if (
          active &&
          generation.current === request &&
          latest.current === null &&
          restored !== undefined
        ) {
          latest.current = restored;
          setValue(restored);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [getEntry]);

  function write(next: string | null) {
    generation.current++;
    latest.current = next;
    enqueue(async () => {
      const current = await getEntry();
      await current.write(next);
    });
  }
  function change(next: string) {
    setValue(next);
    write(next === initial ? null : next);
  }
  function clear() {
    write(null);
  }
  return { value, change, clear, dirty: value !== initial };
}
