const crypto = require('node:crypto');

const getKey = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 64) {
    throw new Error('JWT_SECRET must be configured before student credentials can be protected');
  }
  return crypto.createHash('sha256')
    .update('InternCloud student credential vault v1')
    .update(secret)
    .digest();
};

exports.encryptCredential = (value) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final()
  ]);
  return [iv, cipher.getAuthTag(), ciphertext]
    .map((part) => part.toString('base64url'))
    .join('.');
};

exports.decryptCredential = (vaultValue) => {
  const [ivValue, tagValue, ciphertextValue] = String(vaultValue || '').split('.');
  if (!ivValue || !tagValue || !ciphertextValue) {
    throw new Error('Stored student credential is invalid');
  }
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getKey(),
    Buffer.from(ivValue, 'base64url')
  );
  decipher.setAuthTag(Buffer.from(tagValue, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextValue, 'base64url')),
    decipher.final()
  ]).toString('utf8');
};
