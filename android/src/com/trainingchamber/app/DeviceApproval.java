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
    private static final String SECOND_REQUEST_PREFIX="R2-", THIRD_REQUEST_PREFIX="R3-";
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
        String id=fingerprint(keys.getCertificate(DEVICE).getPublicKey().getEncoded());
        if ("com.trainingchamber.shared3".equals(app.getPackageName())) return THIRD_REQUEST_PREFIX+id;
        return "com.trainingchamber.shared2".equals(app.getPackageName()) ? SECOND_REQUEST_PREFIX+id : id;
    }
    static boolean validRequest(String request) {
        return request.matches("(?:R[23]-)?[0-9A-F]{32}");
    }
    // Keep the original recipient's signed bytes and preference key compatible with 1.4.3.
    // The second edition includes its prefix in the signed payload, even for the same device key.
    private static byte[] payload(String id) { return ("TrainingChamber/guest/1/"+id).getBytes(StandardCharsets.US_ASCII); }
    private static boolean verify(String id,String token,PublicKey key) throws Exception {
        if(!validRequest(id)||!token.matches("TC1-[a-zA-Z0-9_-]{82,112}"))return false;
        Signature sig=Signature.getInstance("SHA256withECDSA");sig.initVerify(key);sig.update(payload(id));
        return sig.verify(Base64.decode(token.substring(4),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING));
    }
    boolean allowed() {
        try{return verify(device(),prefs.getString("grant",""),authority());}catch(Exception e){return false;}
    }
    boolean activate(String token) throws Exception {
        return verify(device(),token,authority()) && prefs.edit().putString("grant",token).commit();
    }
    private static String signed(KeyStore keys, String alias, String message) throws Exception {
        Signature signer=Signature.getInstance("SHA256withECDSA");
        signer.initSign((PrivateKey)keys.getKey(alias,null));
        signer.update(message.getBytes(StandardCharsets.US_ASCII));
        return Base64.encodeToString(signer.sign(), Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
    }
    String updateProof(String path) throws Exception {
        if(!allowed())throw new IllegalStateException("This phone needs approval.");
        String id=device(),stamp=Long.toString(System.currentTimeMillis()/1000);
        KeyStore keys=store();
        org.json.JSONObject proof=new org.json.JSONObject();
        proof.put("request",id);
        proof.put("pub",Base64.encodeToString(keys.getCertificate(DEVICE).getPublicKey().getEncoded(),Base64.NO_WRAP));
        proof.put("grant",prefs.getString("grant","").substring(4));
        proof.put("time",stamp);
        proof.put("signature",signed(keys,DEVICE,"TrainingChamber/update/1/"+id+"/"+stamp+path));
        return proof.toString();
    }
    String friendsProof(String token, boolean personal) throws Exception {
        if(token==null || !token.matches("[a-f0-9]{64}"))throw new IllegalArgumentException();
        if(personal && !canApprove())return "KEY_REQUIRED";
        if(!personal && !allowed())throw new IllegalStateException();
        String id=device(), request=personal?"OWNER-"+id:id;
        KeyStore keys=store();
        String grant=personal?signed(keys,OWNER,"TrainingChamber/friends/owner/1/"+request)
            :prefs.getString("grant","").substring(4);
        org.json.JSONObject proof=new org.json.JSONObject();
        proof.put("request",request);
        proof.put("pub",Base64.encodeToString(keys.getCertificate(DEVICE).getPublicKey().getEncoded(),Base64.NO_WRAP));
        proof.put("grant",grant);
        proof.put("signature",signed(keys,DEVICE,"TrainingChamber/friends/enroll/1/"+request+"/"+token));
        return proof.toString();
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
    private static String approvalPreference(String request) {
        if (request.startsWith(THIRD_REQUEST_PREFIX)) return "approvedDevice3";
        return request.startsWith(SECOND_REQUEST_PREFIX) ? "approvedDevice2" : "approvedDevice";
    }
    synchronized String issue(String id) throws Exception {
        if(!validRequest(id))throw new IllegalArgumentException("Incomplete device request.");
        String preference=approvalPreference(id);
        String existing=prefs.getString(preference,"");
        if(!existing.isEmpty()&&!existing.equals(id))throw new IllegalStateException("A different phone is already approved.");
        Signature signer=Signature.getInstance("SHA256withECDSA");
        signer.initSign((PrivateKey)store().getKey(OWNER,null));signer.update(payload(id));
        String code="TC1-"+Base64.encodeToString(signer.sign(),Base64.URL_SAFE|Base64.NO_PADDING|Base64.NO_WRAP);
        if(!verify(id,code,authority()) || !prefs.edit().putString(preference,id).commit())
            throw new java.io.IOException("Could not save the approval.");
        return code;
    }
}
