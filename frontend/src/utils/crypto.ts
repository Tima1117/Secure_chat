// E2E Encryption utilities using Web Crypto API

export class CryptoService {
  private static keyPair: CryptoKeyPair | null = null;

  // Generate RSA key pair for E2E encryption
  static async generateKeyPair(): Promise<CryptoKeyPair> {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      true,
      ['encrypt', 'decrypt']
    );

    this.keyPair = keyPair;
    return keyPair;
  }

  // Export public key to string
  static async exportPublicKey(publicKey: CryptoKey): Promise<string> {
    const exported = await window.crypto.subtle.exportKey('spki', publicKey);
    return btoa(String.fromCharCode(...new Uint8Array(exported)));
  }

  // Import public key from string
  static async importPublicKey(keyString: string): Promise<CryptoKey> {
    const binaryString = atob(keyString);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    return await window.crypto.subtle.importKey(
      'spki',
      bytes,
      {
        name: 'RSA-OAEP',
        hash: 'SHA-256',
      },
      true,
      ['encrypt']
    );
  }

  // Export private key to string (for storage)
  static async exportPrivateKey(privateKey: CryptoKey): Promise<string> {
    const exported = await window.crypto.subtle.exportKey('pkcs8', privateKey);
    return btoa(String.fromCharCode(...new Uint8Array(exported)));
  }

  // Import private key from string
  static async importPrivateKey(keyString: string): Promise<CryptoKey> {
    const binaryString = atob(keyString);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    return await window.crypto.subtle.importKey(
      'pkcs8',
      bytes,
      {
        name: 'RSA-OAEP',
        hash: 'SHA-256',
      },
      true,
      ['decrypt']
    );
  }

  // Encrypt message with recipient's public key
  static async encryptMessage(message: string, publicKey: CryptoKey): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(message);

    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: 'RSA-OAEP',
      },
      publicKey,
      data
    );

    return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
  }

  // Decrypt message with own private key
  static async decryptMessage(encryptedMessage: string, privateKey: CryptoKey): Promise<string> {
    const binaryString = atob(encryptedMessage);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'RSA-OAEP',
      },
      privateKey,
      bytes
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }

  // Generate AES key for symmetric encryption (for group chats)
  static async generateAESKey(): Promise<CryptoKey> {
    return await window.crypto.subtle.generateKey(
      {
        name: 'AES-GCM',
        length: 256,
      },
      true,
      ['encrypt', 'decrypt']
    );
  }

  // Encrypt with AES (for group chats)
  static async encryptWithAES(message: string, key: CryptoKey): Promise<{ encrypted: string; iv: string }> {
    const encoder = new TextEncoder();
    const data = encoder.encode(message);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
      },
      key,
      data
    );

    return {
      encrypted: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
      iv: btoa(String.fromCharCode(...new Uint8Array(iv))),
    };
  }

  // Decrypt with AES (for group chats)
  static async decryptWithAES(encryptedMessage: string, key: CryptoKey, ivString: string): Promise<string> {
    const encryptedBinary = atob(encryptedMessage);
    const encryptedBytes = new Uint8Array(encryptedBinary.length);
    for (let i = 0; i < encryptedBinary.length; i++) {
      encryptedBytes[i] = encryptedBinary.charCodeAt(i);
    }

    const ivBinary = atob(ivString);
    const iv = new Uint8Array(ivBinary.length);
    for (let i = 0; i < ivBinary.length; i++) {
      iv[i] = ivBinary.charCodeAt(i);
    }

    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
      },
      key,
      encryptedBytes
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }

  // Store keys in localStorage (in production, use more secure storage)
  static storeKeys(publicKey: string, privateKey: string) {
    localStorage.setItem('publicKey', publicKey);
    localStorage.setItem('privateKey', privateKey);
  }

  static getStoredKeys(): { publicKey: string | null; privateKey: string | null } {
    return {
      publicKey: localStorage.getItem('publicKey'),
      privateKey: localStorage.getItem('privateKey'),
    };
  }

  static clearKeys() {
    localStorage.removeItem('publicKey');
    localStorage.removeItem('privateKey');
  }
}
