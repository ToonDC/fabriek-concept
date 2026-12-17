import { createContext, useContext, useEffect, useRef, useState, useMemo } from "react";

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

// Keep a synchronous fallback scoped to this app instance for restricted embeds.
export const DraftMemory = createContext<Map<string, string> | null>(null);

export function useReviewDraft(context: unknown[], initial = "") {
  const location = JSON.stringify(context);
  const memory = useContext(DraftMemory);
  const seed = memory?.get(location);
  const [value, setValue] = useState(seed ?? initial);
  // Lazily derive the storage key once per input, never during server rendering.
  const getEntry = useMemo(() => {
    let cached: ReturnType<typeof entry> | undefined;
    return () => (cached ??= entry(location));
  }, [location]);
  const previous = useRef({ getEntry, location });
  const generation = useRef(0);
  const latest = useRef<string | null>(seed ?? null);
  useEffect(() => {
    let active = true;
    const old = previous.current;
    previous.current = { getEntry, location };
    const moving = old.getEntry !== getEntry && latest.current !== null;
    const draft = latest.current;
    if (moving && draft !== null) {
      memory?.set(location, draft);
      memory?.delete(old.location);
    }
    const request = generation.current;
    enqueue(async () => {
      const current = await getEntry();
      if (moving) {
        await current.write(draft);
        await (await old.getEntry()).write(null);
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
  }, [getEntry, location, memory]);

  function write(next: string | null) {
    generation.current++;
    latest.current = next;
    if (next === null) memory?.delete(location);
    else memory?.set(location, next);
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
