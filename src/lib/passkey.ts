function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function isPasskeySupported(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator.credentials !== "undefined"
  );
}

export async function registerPasskey(
  email: string,
  displayName: string
): Promise<string> {
  if (!isPasskeySupported()) {
    throw new Error(
      "Passkey requires HTTPS (Vercel) or localhost in this browser."
    );
  }

  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);

  const userId = new TextEncoder().encode(email);

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: "SOVO × Strucureo",
        id: window.location.hostname,
      },
      user: {
        id: userId,
        name: email,
        displayName: displayName || email,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 }, // ES256
        { type: "public-key", alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "preferred",
      },
      timeout: 60000,
      attestation: "none",
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("Passkey setup was cancelled.");
  }

  return toBase64Url(credential.rawId);
}

export async function verifyPasskey(credentialId: string): Promise<boolean> {
  if (!isPasskeySupported()) {
    throw new Error(
      "Passkey requires HTTPS (Vercel) or localhost in this browser."
    );
  }

  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          id: fromBase64Url(credentialId),
          type: "public-key",
        },
      ],
      userVerification: "required",
      timeout: 60000,
    },
  });

  return Boolean(assertion);
}
