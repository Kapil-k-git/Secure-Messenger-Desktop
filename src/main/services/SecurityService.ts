/**
 * SecurityService
 * 
 * Handles encryption and decryption of message bodies.
 * currently uses a placeholder implementation to demonstrate
 * the architectural boundary.
 */
export class SecurityService {
  /**
   * Encrypts a plaintext string.
   * @param text The plaintext to encrypt
   * @returns The encrypted string (placeholder)
   */
  public encrypt(text: string): string {
    // In a real application, use a proper algorithm like AES-GCM
    // e.g., crypto.createCipheriv(...)
    return `[ENC]${Buffer.from(text).toString('base64')}`
  }

  /**
   * Decrypts an encrypted string.
   * @param text The encrypted string
   * @returns The decrypted plaintext (placeholder)
   */
  public decrypt(text: string): string {
    if (text.startsWith('[ENC]')) {
      try {
        const payload = text.slice(5) // Remove [ENC] prefix
        return Buffer.from(payload, 'base64').toString('utf-8')
      } catch (e) {
        console.error('SecurityService: Failed to decrypt message')
        return '[Decryption Failed]'
      }
    }
    // Assume plaintext if not prefixed (legacy/system messages)
    return text
  }
}

export const securityService = new SecurityService()
