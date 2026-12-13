package com.trainingchamber.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.SystemClock;
import android.provider.Settings;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Checks the private feed on foreground entry and hands a verified update to Android. */
final class RecipientUpdates {
    private static final String ORIGIN="https://chamber-recipient-updates.opalhake16384.chatgpt.site";
    private static final int SOURCE_SETTINGS=7341;
    private final Activity activity;
    private final DeviceApproval approval;
    private final String route;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private boolean active,checking,awaitingPermission,installReady;
    private volatile boolean closed,cancelled;
    private long nextCheck;
    private Release available;
    private ProgressDialog progress;
    private AlertDialog prompt;

    RecipientUpdates(Activity activity,DeviceApproval approval){
        this.activity=activity;this.approval=approval;
        String pkg=activity.getPackageName();
        route="/app/"+(pkg.endsWith(".shared3")?"3":pkg.endsWith(".shared2")?"2":"1")+"/";
    }
    private static final class Release {
        final long code,size;
        final String version,sha;
        Release(JSONObject json,String pkg) throws Exception{
            code=json.getLong("versionCode");size=json.getLong("size");
            version=json.getString("versionName");sha=json.getString("sha256");
            if(!pkg.equals(json.getString("packageName"))||code<=0||size<=0||size>1024L*1024*1024||
               !sha.matches("[a-f0-9]{64}")||!version.matches("[0-9]+(?:\\.[0-9]+){1,3}"))
                throw new IOException("Invalid release");
        }
    }
    private HttpURLConnection open(String path) throws Exception{
        HttpURLConnection c=(HttpURLConnection)new URL(ORIGIN+path).openConnection();
        c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(30000);
        c.setUseCaches(false);c.setRequestProperty("X-Chamber-Device",approval.updateProof(path));
        return c;
    }
    private PackageInfo installed() throws Exception{
        return activity.getPackageManager().getPackageInfo(activity.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
    }
    void resume(){
        active=true;
        if(closed||awaitingPermission||progress!=null||prompt!=null)return;
        if(installReady){launchInstaller();return;}
        if(available!=null){offer();return;}
        if(checking||SystemClock.elapsedRealtime()<nextCheck)return;
        checking=true;nextCheck=SystemClock.elapsedRealtime()+60000;
        io.execute(()->{
            Release found=null;
            try{
                if(approval.allowed()){
                    HttpURLConnection c=open(route+"latest");
                    try{
                        if(c.getResponseCode()==200)try(InputStream in=c.getInputStream()){
                            ByteArrayOutputStream out=new ByteArrayOutputStream();
                            byte[] buf=new byte[1024];int n;
                            while((n=in.read(buf))!=-1){
                                if(out.size()+n>8192)throw new IOException("Invalid release information");
                                out.write(buf,0,n);
                            }
                            Release next=new Release(new JSONObject(out.toString("UTF-8")),activity.getPackageName());
                            if(next.code>installed().getLongVersionCode())found=next;
                        }
                    }finally{c.disconnect();}
                }
            }catch(Exception ignored){/* Offline use remains available. Retry on a later foreground entry. */}
            final Release result=found;
            activity.runOnUiThread(()->{checking=false;if(closed)return;available=result;if(active)offer();});
        });
    }
    void pause(){active=false;}
    private void offer(){
        if(available==null||prompt!=null||closed||!active)return;
        String name=activity.getApplicationInfo().loadLabel(activity.getPackageManager()).toString();
        prompt=new AlertDialog.Builder(activity).setTitle("Update available")
            .setMessage(name+" "+available.version+" is ready to install.")
            .setNegativeButton("Later",(d,w)->dismissOffer())
            .setPositiveButton("Install",(d,w)->{prompt=null;download(available);})
            .setOnCancelListener(d->dismissOffer()).show();
    }
    private void dismissOffer(){available=null;prompt=null;}
    private File archive(Release r){return new File(new File(activity.getCacheDir(),"updates"),r.sha+".apk");}
    private boolean transfer(InputStream in,FileOutputStream out,Release r) throws Exception{
        MessageDigest hash=MessageDigest.getInstance("SHA-256");byte[] buf=new byte[65536];long count=0;
        int n,shown=-1;
        while((n=in.read(buf))!=-1){
            if(cancelled||closed)throw new IOException("Cancelled");
            count+=n;if(count>r.size)throw new IOException("Unexpected download size");
            hash.update(buf,0,n);if(out!=null)out.write(buf,0,n);
            int percent=(int)(100*count/r.size);
            if(percent!=shown){shown=percent;activity.runOnUiThread(()->{if(progress!=null)progress.setProgress(percent);});}
        }
        StringBuilder hex=new StringBuilder();for(byte b:hash.digest())hex.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
        return count==r.size && r.sha.contentEquals(hex);
    }
    private void fetchArchive(Release r) throws Exception{
        File target=archive(r),dir=target.getParentFile();
        if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("Storage unavailable");
        boolean cached=false;
        if(target.isFile())try(FileInputStream in=new FileInputStream(target)){cached=transfer(in,null,r);}
        if(!cached){
            HttpURLConnection c=open(route+r.sha);
            File part=File.createTempFile("pending-",".part",dir);
            try{
                if(c.getResponseCode()!=200)throw new IOException("Download unavailable");
                try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(part)){
                    if(!transfer(in,out,r))throw new IOException("Incomplete download");
                }
                if(!part.renameTo(target))throw new IOException("Storage unavailable");
            }finally{c.disconnect();part.delete();}
        }
        PackageInfo apk=activity.getPackageManager().getPackageArchiveInfo(target.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
        PackageInfo current=installed();
        if(apk==null||apk.signingInfo==null||!current.packageName.equals(apk.packageName)||
           apk.getLongVersionCode()!=r.code||r.code<=current.getLongVersionCode()||
           !Arrays.equals(current.signingInfo.getApkContentsSigners(),apk.signingInfo.getApkContentsSigners())){
            target.delete();throw new IOException("The update does not match this installation.");
        }
        File[] older=dir.listFiles((d,n)->n.endsWith(".apk")&&!n.equals(target.getName()));
        if(older!=null)for(File f:older)f.delete();
    }
    private void download(Release r){
        cancelled=false;progress=new ProgressDialog(activity);
        progress.setTitle("Downloading update");progress.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        progress.setMax(100);progress.setCancelable(true);progress.setOnCancelListener(d->cancelled=true);progress.show();
        io.execute(()->{
            boolean success=false;
            try{fetchArchive(r);success=true;}catch(Exception ignored){}
            final boolean ready=success;
            activity.runOnUiThread(()->{
                if(closed)return;
                if(progress!=null){progress.dismiss();progress=null;}
                if(cancelled){available=null;return;}
                if(ready){installReady=true;if(active)launchInstaller();}
                else if(active){
                    prompt=new AlertDialog.Builder(activity).setTitle("Update couldn’t download")
                        .setMessage("Check your connection and free space, then try again.")
                        .setNegativeButton("Later",(d,w)->dismissOffer())
                        .setPositiveButton("Retry",(d,w)->{prompt=null;download(r);})
                        .setOnCancelListener(d->dismissOffer()).show();
                }
            });
        });
    }
    private void launchInstaller(){
        if(available==null||closed)return;
        installReady=false;
        try{
            if(!activity.getPackageManager().canRequestPackageInstalls()){
                awaitingPermission=true;
                activity.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:"+activity.getPackageName())),SOURCE_SETTINGS);
                return;
            }
            Uri uri=new Uri.Builder().scheme("content").authority(activity.getPackageName()+".updates")
                .appendPath(archive(available).getName()).build();
            Intent install=new Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);install.setClipData(ClipData.newRawUri("Update",uri));
            activity.startActivity(install);available=null;
        }catch(RuntimeException e){
            awaitingPermission=false;available=null;
            new AlertDialog.Builder(activity).setMessage("Android couldn’t open the installer. Check the app’s install permission and try again.").setPositiveButton("OK",null).show();
        }
    }
    boolean returned(int request){
        if(request!=SOURCE_SETTINGS)return false;
        awaitingPermission=false;
        if(available!=null && activity.getPackageManager().canRequestPackageInstalls()){
            installReady=true;if(active)launchInstaller();
        }else available=null;
        return true;
    }
    void close(){closed=true;cancelled=true;io.shutdownNow();if(progress!=null)progress.dismiss();if(prompt!=null)prompt.dismiss();}
}
