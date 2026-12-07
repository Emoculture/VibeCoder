package dev.aleksei.vibecoder;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Stores only ciphertext in preferences; the encryption key is held by Android Keystore. */
final class GeminiKeyStore {
  private static final String PROVIDER = "AndroidKeyStore";
  private static final String ALIAS = "vibecoder_gemini_local_v1";
  private final SharedPreferences prefs;
  GeminiKeyStore(Context context) { prefs = context.getSharedPreferences("gemini_local", Context.MODE_PRIVATE); }

  private SecretKey key(boolean create) throws Exception {
    KeyStore store = KeyStore.getInstance(PROVIDER);
    store.load(null);
    if (store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
    if (!create) throw new IllegalStateException("Key unavailable");
    KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, PROVIDER);
    generator.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setKeySize(256).build());
    return generator.generateKey();
  }

  String load() {
    try {
      String raw = prefs.getString("ciphertext", "");
      if (raw.isEmpty()) return null;
      String[] parts = raw.split(":", -1);
      if (parts.length != 2) return null;
      Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
      cipher.init(Cipher.DECRYPT_MODE, key(false), new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
      String value = new String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
      return value.matches("[A-Za-z0-9_-]{20,256}") ? value : null;
    } catch (Exception e) { return null; }
  }

  boolean save(String value) {
    try {
      Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
      cipher.init(Cipher.ENCRYPT_MODE, key(true));
      String iv = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP);
      String encrypted = Base64.encodeToString(cipher.doFinal(value.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
      return prefs.edit().putString("ciphertext", iv + ":" + encrypted).commit();
    } catch (Exception e) { return false; }
  }

  boolean clear() {
    try {
      KeyStore store = KeyStore.getInstance(PROVIDER);
      store.load(null);
      store.deleteEntry(ALIAS);
      prefs.edit().remove("ciphertext").apply();
      return true;
    } catch (Exception e) { return prefs.edit().remove("ciphertext").commit(); }
  }
}
