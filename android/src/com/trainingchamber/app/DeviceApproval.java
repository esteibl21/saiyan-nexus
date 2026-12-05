package com.trainingchamber.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.security.keystore.KeyProtection;
import android.util.Base64;
import java.io.InputStream;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.security.cert.Certificate;
import java.security.cert.CertificateFactory;
import java.security.spec.ECGenParameterSpec;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

final class DeviceApproval {
    private static final String DEVICE="chamber-device", OWNER="chamber-invitation-owner";
    private final Context app;
    private final SharedPreferences prefs;
    DeviceApproval(Context app) { this.app=app; prefs=app.getSharedPreferences("invitation",Context.MODE_PRIVATE); }
    private KeyStore store() throws Exception { KeyStore k=KeyStore.getInstance("AndroidKeyStore");k.load(null);return k; }
    private PublicKey authority() throws Exception {
        try(InputStream in=app.getAssets().open("approval.cer")) {
            return CertificateFactory.getInstance("X.509").generateCertificate(in).getPublicKey();
        }
    }
    static String fingerprint(byte[] publicKey) throws Exception {
        byte[] bytes=MessageDigest.getInstance("SHA-256").digest(publicKey);
        StringBuilder id=new StringBuilder();
        for(int i=0;i<16;i++)id.append(String.format(Locale.ROOT,"%02X",bytes[i]));
        return id.toString();
    }
    String device() throws Exception {
        KeyStore keys=store();
        if(!keys.containsAlias(DEVICE)){
            KeyPairGenerator gen=KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC,"AndroidKeyStore");
            gen.initialize(new KeyGenParameterSpec.Builder(DEVICE,KeyProperties.PURPOSE_SIGN|KeyProperties.PURPOSE_VERIFY)
                .setAlgorithmParameterSpec(new ECGenParameterSpec("secp256r1")).setDigests(KeyProperties.DIGEST_SHA256).build());
            gen.generateKeyPair();
        }
        return fingerprint(keys.getCertificate(DEVICE).getPublicKey().getEncoded());
    }
    private static byte[] payload(String id) { return ("TrainingChamber/guest/1/"+id).getBytes(StandardCharsets.US_ASCII); }
    private static boolean verify(String id,String token,PublicKey key) throws Exception {
        if(!id.matches("[0-9A-F]{32}")||!token.matches("TC1-[a-zA-Z0-9_-]{82,112}"))return false;
        Signature sig=Signature.getInstance("SHA256withECDSA");sig.initVerify(key);sig.update(payload(id));
        return sig.verify(Base64.decode(token.substring(4),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING));
    }
    boolean allowed() {
        try{return verify(device(),prefs.getString("grant",""),authority());}catch(Exception e){return false;}
    }
    boolean activate(String token) throws Exception {
        return verify(device(),token,authority()) && prefs.edit().putString("grant",token).commit();
    }
    boolean canApprove() throws Exception { return store().containsAlias(OWNER); }
    void importOwner(InputStream input) throws Exception {
        KeyStore container=KeyStore.getInstance("PKCS12");container.load(input,new char[0]);
        String alias=container.aliases().nextElement();Certificate cert=container.getCertificate(alias);
        if(!MessageDigest.isEqual(cert.getPublicKey().getEncoded(),authority().getEncoded()))throw new IllegalArgumentException();
        PrivateKey privateKey=(PrivateKey)container.getKey(alias,new char[0]);
        KeyStore.PrivateKeyEntry entry=new KeyStore.PrivateKeyEntry(privateKey,new Certificate[]{cert});
        store().setEntry(OWNER,entry,new KeyProtection.Builder(KeyProperties.PURPOSE_SIGN)
            .setDigests(KeyProperties.DIGEST_SHA256).build());
    }
    String previousDevice(){ return prefs.getString("approvedDevice",""); }
    synchronized String issue(String id) throws Exception {
        String existing=previousDevice();
        if(!existing.isEmpty()&&!existing.equals(id))throw new IllegalStateException("A different phone is already approved.");
        if(!id.matches("[0-9A-F]{32}"))throw new IllegalArgumentException();
        Signature signer=Signature.getInstance("SHA256withECDSA");
        signer.initSign((PrivateKey)store().getKey(OWNER,null));signer.update(payload(id));
        String code="TC1-"+Base64.encodeToString(signer.sign(),Base64.URL_SAFE|Base64.NO_PADDING|Base64.NO_WRAP);
        if(!verify(id,code,authority()) || !prefs.edit().putString("approvedDevice",id).commit())throw new IllegalStateException();
        return code;
    }
}
