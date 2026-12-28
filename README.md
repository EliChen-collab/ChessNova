# ChessNova

A cat-themed chess website published from the root of the main branch on GitHub Pages.

## Player accounts and security

ChessNova uses Supabase Auth for email/password accounts. Email confirmation is required, password reset is supported, and the browser never receives the database service-role credential or the data-encryption key.

Security model:
- Supabase Auth stores passwords using its password-hashing system. ChessNova never stores or encrypts passwords itself.
- Email verification is required before the app loads a player profile.
- The public Supabase project URL and publishable/anon key are used by the browser. These are designed to be public; database permissions and RLS are the security boundary.
- The Supabase Edge Function validates the signed-in user, then encrypts private player data with AES-256-GCM. Each save uses a fresh random 96-bit IV and binds ciphertext to that user's ID as authenticated additional data.
- The encryption key and Supabase service-role key exist only in Supabase's server-side function environment. They must never be committed to GitHub or pasted into browser code.
- The private_player_data table stores ciphertext only and has no access for browser roles. Only the authenticated Edge Function uses its server-side service credential.
- Current encrypted fields: rapid rating, rating deviation, board skin, and piece-set preference.

## One-time Supabase setup

### 1. Create a Supabase project

Create a project in the Supabase dashboard. Keep the database password and recovery credentials private.

### 2. Configure email authentication

In Authentication settings:
1. Enable the Email provider.
2. Enable Confirm email.
3. Set the minimum password length to 12 characters (or stricter).
4. Configure SMTP/email delivery for reliable verification and password-reset messages. The built-in mail service may have sending limits.
5. Under URL Configuration, set the Site URL to:
   https://elichen-collab.github.io/ChessNova/
6. Add that exact URL to the allowed Redirect URLs.

Verification and password-reset links return to the ChessNova page. Users must verify their email before logging in.

### 3. Configure the browser's public project values

In Project Settings → API, copy the Project URL and the publishable key (or legacy anon key). Put them in supabase-config.js:

    window.CHESSNOVA_SUPABASE_URL = "https://YOUR_PROJECT_REF.supabase.co";
    window.CHESSNOVA_SUPABASE_ANON_KEY = "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY";

This file is public because GitHub Pages serves it to every visitor. Only use the publishable/anon key here. Never put the service_role key, database password, SMTP password, or encryption key in this file.

### 4. Create the database tables

Open Supabase Dashboard → SQL Editor and run the complete supabase-schema.sql file. It enables RLS on player profiles and creates a private ciphertext-only table with all browser access revoked.

### 5. Deploy the private encryption function

Install the Supabase CLI and authenticate:

    supabase login
    supabase link --project-ref YOUR_PROJECT_REF

Generate a random 256-bit encryption key locally and store it in a password manager. Do not commit it or send it in chat:

    CHESSNOVA_DATA_ENCRYPTION_KEY="$(openssl rand -base64 32)"
    supabase secrets set CHESSNOVA_DATA_ENCRYPTION_KEY="$CHESSNOVA_DATA_ENCRYPTION_KEY"
    unset CHESSNOVA_DATA_ENCRYPTION_KEY

Supabase provides SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to Edge Functions in its server environment. The function uses the service-role key only server-side after independently validating the caller's JWT and email verification. Do not copy that key anywhere else.

Deploy the function:

    supabase functions deploy chessnova-private-data

Do not disable JWT verification for this function.

### 6. Publish and test

Commit the configured supabase-config.js and app files to main. Then test:
1. Register with an email and a 12+ character password.
2. Open the verification email and follow its link back to ChessNova.
3. Log in.
4. Change a board skin or piece set and finish a game to update the rating.
5. Sign out, then sign in on another device. The saved rating and preferences should restore.
6. Test Forgot password and complete the reset link.

## Encryption-key rotation and recovery

The Edge Function currently uses key version 1. Replacing the secret without re-encrypting existing rows would make old player data unreadable. Before rotating the key, export/decrypt and re-encrypt every row using a controlled server-side migration, then update the key version. Keep a secure backup of the key; losing it means the encrypted player data cannot be recovered.

## GitHub safety checklist

Never commit:
- Supabase service_role or secret keys
- CHESSNOVA_DATA_ENCRYPTION_KEY
- Database passwords or SMTP credentials
- .env files, access tokens, or user passwords

The repository includes placeholders only. The publishable/anon key is intentionally public and must always be paired with correct RLS and server-side authorization.