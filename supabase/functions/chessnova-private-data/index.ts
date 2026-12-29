import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const KEY_VERSION = 1;
const ALLOWED_ORIGINS = new Set([
  "https://elichen-collab.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);

function cors(origin: string | null): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://elichen-collab.github.io";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}
function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers });
}
function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function getEncryptionKey(): Uint8Array {
  const encoded = Deno.env.get("CHESSNOVA_DATA_ENCRYPTION_KEY");
  if (!encoded) throw new Error("Encryption service is not configured.");
  const bytes = fromBase64(encoded.trim());
  if (bytes.length !== 32) throw new Error("Encryption key must decode to exactly 32 bytes.");
  return bytes;
}
async function importEncryptionKey(bytes: Uint8Array): Promise<CryptoKey> {
  return await crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
const boardSkins = new Set([
  "Original", "Strawberry Cat", "Black Cat", "Orange Tabby", "Galaxy Cat", "Cat Café",
  "Sakura Garden", "Ocean Paws", "Matcha Garden", "Midnight Moon", "Pumpkin Patch",
  "Lavender Dream", "Arctic Snow",
]);
const pieceSkins = new Set([
  "Original Staunton", "Cat Café Cats", "Strawberry Kittens", "Calico Cats", "Witch Cats",
  "Space Cats", "Sushi Kittens", "Royal Purrs", "Royal Porcelain", "Neon Arcade",
  "Woodland Spirits", "Pixel Chess", "Celestial Gold", "Orange Cream Kingdom",
]);
function validatePayload(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid player data.");
  const input = value as Record<string, unknown>;
  const allowed = new Set(["rapid_rating", "rating_deviation", "board_skin", "piece_skin"]);
  if (Object.keys(input).some((key) => !allowed.has(key))) throw new Error("Unsupported player-data field.");
  const payload: Record<string, unknown> = {};
  if (input.rapid_rating !== undefined) {
    if (typeof input.rapid_rating !== "number" || !Number.isInteger(input.rapid_rating) || input.rapid_rating < 100 || input.rapid_rating > 4000) throw new Error("Invalid rating.");
    payload.rapid_rating = input.rapid_rating;
  }
  if (input.rating_deviation !== undefined) {
    if (typeof input.rating_deviation !== "number" || !Number.isInteger(input.rating_deviation) || input.rating_deviation < 45 || input.rating_deviation > 350) throw new Error("Invalid rating deviation.");
    payload.rating_deviation = input.rating_deviation;
  }
  if (input.board_skin !== undefined) {
    if (typeof input.board_skin !== "string" || !boardSkins.has(input.board_skin)) throw new Error("Invalid board skin.");
    payload.board_skin = input.board_skin;
  }
  if (input.piece_skin !== undefined) {
    if (typeof input.piece_skin !== "string" || !pieceSkins.has(input.piece_skin)) throw new Error("Invalid piece skin.");
    payload.piece_skin = input.piece_skin;
  }
  if (Object.keys(payload).length === 0) throw new Error("No supported player data supplied.");
  return payload;
}

Deno.serve(async (request: Request) => {
  const headers = cors(request.headers.get("origin"));
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, headers);

  try {
    const authorization = request.headers.get("Authorization");
    if (!authorization || !authorization.startsWith("Bearer ")) {
      return json({ error: "Sign in is required." }, 401, headers);
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: "Private-data service is not configured." }, 503, headers);
    }

    // Validate the caller's JWT with Supabase Auth before using any privileged database access.
    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    const user = authData.user;
    if (authError || !user || !user.email_confirmed_at) {
      return json({ error: "A verified account is required." }, 401, headers);
    }

    // The service-role credential exists only in the Supabase Edge Function environment.
    // The user ID always comes from the verified JWT, never from request data.
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await request.json();
    if (!body || (body.action !== "save" && body.action !== "load")) {
      return json({ error: "Unsupported action." }, 400, headers);
    }

    const key = await importEncryptionKey(getEncryptionKey());
    if (body.action === "save") {
      const payload = validatePayload(body.payload);
      const plaintext = encoder.encode(JSON.stringify(payload));
      if (plaintext.length > 16384) return json({ error: "Player data is too large." }, 413, headers);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(user.id), tagLength: 128 },
        key,
        plaintext,
      );
      const { error } = await admin.from("private_player_data").upsert({
        user_id: user.id,
        ciphertext: toBase64(new Uint8Array(ciphertext)),
        iv: toBase64(iv),
        key_version: KEY_VERSION,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (error) {
        console.error("Encrypted data write failed:", error.message);
        return json({ error: "Could not save encrypted player data." }, 500, headers);
      }
      return json({ ok: true }, 200, headers);
    }

    const { data: row, error } = await admin.from("private_player_data")
      .select("ciphertext,iv,key_version")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      console.error("Encrypted data read failed:", error.message);
      return json({ error: "Could not load encrypted player data." }, 500, headers);
    }
    if (!row) return json({ payload: null }, 200, headers);
    if (row.key_version !== KEY_VERSION) return json({ error: "This account uses an unsupported encryption-key version." }, 409, headers);

    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(row.iv), additionalData: encoder.encode(user.id), tagLength: 128 },
      key,
      fromBase64(row.ciphertext),
    );
    const payload = JSON.parse(decoder.decode(plaintext));
    return json({ payload }, 200, headers);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected private-data error.";
    if (message.startsWith("Invalid") || message.startsWith("Unsupported") || message.startsWith("No supported")) {
      return json({ error: message }, 400, cors(request.headers.get("origin")));
    }
    console.error("ChessNova private-data function error:", message);
    return json({ error: "Private-data operation failed. Check server configuration." }, 500, cors(request.headers.get("origin")));
  }
});