package com.trainingchamber.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.view.Gravity;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.DisplayCutout;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;

public final class ChamberActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net", ORIGIN="https://"+HOST;
    private static final String FRIENDS_HOST="training-chamber-friends.opalhake16384.chatgpt.site";
    private static final int PICK=20,CAPTURE=21,OWNER_KEY=22,EXPORT=23,CAMERA=24,FRIENDS_KEY=25;
    private WebView web;
    private CardioHealth cardio;
    private HeartPicker heart;
    private boolean stepPermissionOpen,cardioDestination;
    private void stepTracking(boolean user){
        if(!personal && !approval.allowed())return;
        android.content.SharedPreferences prefs=PhoneSteps.prefs(this);
        if(user)prefs.edit().putBoolean("wanted",true).apply();
        if(!prefs.getBoolean("wanted",true))return;
        try{
            if(!new org.json.JSONObject(PhoneSteps.snapshot(this)).optBoolean("supported"))return;
            if(PhoneSteps.allowed(this)){
                prefs.edit().putBoolean("enabled",true).apply();
                PhoneSteps.start(this);
            }else if(!stepPermissionOpen && (user||!prefs.getBoolean("asked",false))){
                if(user && prefs.getBoolean("asked",false) && !shouldShowRequestPermissionRationale(Manifest.permission.ACTIVITY_RECOGNITION)){
                    startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));return;
                }
                stepPermissionOpen=true;prefs.edit().putBoolean("asked",true).apply();
                requestPermissions(new String[]{Manifest.permission.ACTIVITY_RECOGNITION},PhoneSteps.PERMISSION);
            }
        }catch(Exception e){message("Open Android app permissions to allow Physical activity.");}
    }
    private void openCardioDestination(){
        if(cardioDestination && web!=null && appInterfaceReady){
            cardioDestination=false;web.evaluateJavascript("location.hash='training/cardio'",null);
        }
    }
    private void cardioReply(org.json.JSONObject payload){
        if(web!=null && !isDestroyed())web.evaluateJavascript("window.ChamberCardio?.receive("+payload.toString()+")",null);
    }
    private FrameLayout root;
    private LaunchScene launchScreen;
    private View currentScreen;
    private boolean launchSequenceDone, destinationDrawn, appInterfaceReady, entrySent, resumed;
    private DeviceApproval approval;
    private RecipientUpdates updates;
    private boolean personal,requestCapture,waitingToOpen,imeOpen;
    private int cutoutTop;
    private PermissionRequest videoRequest;
    private ValueCallback<Uri[]> chooser;
    private File exportFile;
    private String exportName,exportType;
    private FileOutputStream output;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        cardioDestination="com.trainingchamber.CARDIO".equals(getIntent().getAction());
        if(state==null)receiveFriendInvite(getIntent());
        Window w=getWindow();
        WindowManager.LayoutParams attributes=w.getAttributes();
        attributes.layoutInDisplayCutoutMode=WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        w.setAttributes(attributes);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.setNavigationBarContrastEnforced(false);
        w.setStatusBarContrastEnforced(false);
        if(Build.VERSION.SDK_INT>=30)w.setDecorFitsSystemWindows(false);
        hideSystemBars();
        personal=getPackageName().endsWith(".personal");
        approval=new DeviceApproval(this);
        if(!personal)updates=new RecipientUpdates(this,approval);
        root=new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        setContentView(root);
        if(!LaunchScene.preferences(this).getBoolean("clubMode",false))showLaunchScreen();
        if(personal||approval.allowed())prepareApp();
        else {
            showActivation();
            destinationReady();
        }
    }
    private static final java.util.regex.Pattern INVITE_CODE=
        java.util.regex.Pattern.compile("\\bTCF-[0-9A-F]{24}\\b",java.util.regex.Pattern.CASE_INSENSITIVE);
    private static String inviteCode(CharSequence text){
        if(text==null || text.length()>8192)return "";
        java.util.regex.Matcher match=INVITE_CODE.matcher(text);
        if(!match.find())return "";
        String code=match.group().toUpperCase(Locale.ROOT);
        while(match.find())if(!code.equalsIgnoreCase(match.group()))return "";
        return code;
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        receiveFriendInvite(intent);
        if("com.trainingchamber.CARDIO".equals(intent.getAction())){cardioDestination=true;openCardioDestination();}
    }
    private void receiveFriendInvite(Intent intent){
        if(intent==null || !Intent.ACTION_SEND.equals(intent.getAction()) || !"text/plain".equals(intent.getType()))return;
        String code=inviteCode(intent.getCharSequenceExtra(Intent.EXTRA_TEXT));
        if(code.isEmpty()){message("Share a Training Chamber message containing one friend invite.");return;}
        getSharedPreferences("friend-inbox",MODE_PRIVATE).edit().putString("code",code).apply();
        notifyFriendInvite();
    }
    private void notifyFriendInvite(){
        if(web!=null && !getSharedPreferences("friend-inbox",MODE_PRIVATE).getString("code","").isEmpty())
            web.evaluateJavascript("window.dispatchEvent(new Event('chamberfriendinvite'))",null);
    }
    private void showLaunchScreen(){
        launchScreen=new LaunchScene(this,()->{launchSequenceDone=true;revealDestination();});
        root.addView(launchScreen);
    }
    private void destinationReady(){
        destinationDrawn=true;
        revealDestination();
    }
    private void revealDestination(){
        if(launchScreen==null||!launchSequenceDone||!destinationDrawn)return;
        root.removeView(launchScreen);
        launchScreen=null;
        if(currentScreen!=null)currentScreen.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        enterApp();
    }
    private void enterApp(){
        if(entrySent||!appInterfaceReady||launchScreen!=null||web==null||!resumed||!hasWindowFocus())return;
        entrySent=true;
        web.post(()->stepTracking(false));
        web.evaluateJavascript("window.ChamberLaunch?.enter("+android.animation.ValueAnimator.areAnimatorsEnabled()+")",null);
    }
    private void prepareApp(){
        waitingToOpen=true;
        if(hasWindowFocus())scheduleOpen();
    }
    @Override public void onWindowFocusChanged(boolean hasFocus){
        super.onWindowFocusChanged(hasFocus);
        if(hasFocus){hideSystemBars();scheduleOpen();enterApp();}
    }
    private void scheduleOpen(){
        if(!waitingToOpen)return;
        waitingToOpen=false;
        // Let Android draw the initial window and acknowledge focus before cold WebView startup.
        getWindow().getDecorView().postOnAnimation(()->getWindow().getDecorView().post(()->{
            if(!isFinishing()&&!isDestroyed())openApp();
        }));
    }
    @Override protected void onResume(){
        super.onResume();
        resumed=true;
        if(updates!=null)updates.resume();
        if(web!=null && appInterfaceReady)web.evaluateJavascript("window.dispatchEvent(new Event('chamberresume'))",null);
        hideSystemBars();
        enterApp();
        if(entrySent && PhoneSteps.allowed(this) && PhoneSteps.prefs(this).getBoolean("wanted",true) && !PhoneSteps.prefs(this).getBoolean("enabled",false))stepTracking(false);
    }
    @Override protected void onPause(){
        resumed=false;
        if(updates!=null)updates.pause();
        if(launchScreen!=null)launchScreen.finish();
        super.onPause();
    }
    private void hideSystemBars(){
        Window window=getWindow();
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController controller=window.getDecorView().getWindowInsetsController();
            if(controller!=null){
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        }else{
            window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                |View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                |View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                |View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
    private void applyCutoutTop(){
        if(web!=null)web.evaluateJavascript("document.documentElement.style.setProperty('--chamber-cutout-top','"
            +Math.round(cutoutTop/getResources().getDisplayMetrics().density)+"px')",null);
    }
    private void showContent(View content){
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(9,18,32));
        frame.addView(content);
        frame.setOnApplyWindowInsetsListener((v,insets)->{
            DisplayCutout cutout=insets.getDisplayCutout();
            int top=cutout==null?0:cutout.getSafeInsetTop();
            int left=cutout==null?0:cutout.getSafeInsetLeft();
            int right=cutout==null?0:cutout.getSafeInsetRight();
            int bottom=cutout==null?0:cutout.getSafeInsetBottom();
            int keyboard;
            if(Build.VERSION.SDK_INT>=30)keyboard=insets.getInsets(WindowInsets.Type.ime()).bottom;
            else{
                int inset=insets.getSystemWindowInsetBottom();
                keyboard=inset>90*getResources().getDisplayMetrics().density?inset:0;
            }
            frame.setPadding(left,content==web?0:top,right,Math.max(bottom,keyboard));
            if(cutoutTop!=top){cutoutTop=top;applyCutoutTop();}
            if(imeOpen && keyboard==0)v.post(this::hideSystemBars);
            imeOpen=keyboard>0;
            return Build.VERSION.SDK_INT>=30?WindowInsets.CONSUMED:insets.consumeSystemWindowInsets();
        });
        if(currentScreen!=null)root.removeView(currentScreen);
        currentScreen=frame;
        if(launchScreen!=null)frame.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        root.addView(frame,0);
        frame.requestApplyInsets();
        hideSystemBars();
    }
    private void message(String text){ Toast.makeText(this,text,Toast.LENGTH_LONG).show(); }
    private void share(String text){
        Intent i=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text);
        startActivity(Intent.createChooser(i,"Share with"));
    }
    private void copy(String text){((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Training Chamber",text));message("Copied");}
    private Button button(String text,View.OnClickListener onClick){
        Button b=new Button(this);b.setAllCaps(false);b.setText(text);b.setOnClickListener(onClick);return b;
    }
    private TextView label(String text,int size){TextView v=new TextView(this);v.setText(text);v.setTextSize(size);v.setTextColor(Color.rgb(241,241,235));v.setPadding(0,14,0,12);return v;}
    private void showActivation(){
        ScrollView screen=new ScrollView(this);screen.setBackgroundColor(Color.rgb(9,18,32));
        LinearLayout column=new LinearLayout(this);column.setOrientation(LinearLayout.VERTICAL);column.setPadding(38,44,38,24);
        screen.addView(column);showContent(screen);
        ImageView icon=new ImageView(this);icon.setImageResource(getApplicationInfo().icon);column.addView(icon,120,120);
        column.addView(label("Saiyan Training Chamber",29));
        column.addView(label("Activate this phone",21));
        column.addView(label("Share this phone’s request with the owner. Paste the approval code they send back to start your own plan.",16));
        try {
            String id=approval.device();TextView request=label(id,17);request.setTextIsSelectable(true);column.addView(request);
            column.addView(button("Share device request",v->share(id)));column.addView(button("Copy device request",v->copy(id)));
            EditText code=new EditText(this);code.setHint("Approval code");code.setSingleLine(true);column.addView(code);
            column.addView(button("Activate",v->{
                try{if(approval.activate(code.getText().toString().trim())){prepareApp();if(updates!=null)updates.resume();}else code.setError("This code does not match this phone.");}
                catch(Exception e){code.setError("Enter the full approval code for this phone.");}
            }));
        }catch(Exception e){column.addView(label("Device key unavailable. Restart the app and try again.",16));}
    }
    private void owner(){
        if(!personal)return;
        try {
            if(!approval.canApprove()){
                new AlertDialog.Builder(this).setTitle("Approve a recipient").setMessage("Choose your private Chamber owner key to enable approval on this phone.")
                    .setPositiveButton("Choose key",(d,w)->startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),OWNER_KEY))
                    .setNegativeButton("Cancel",null).show();return;
            }
        }catch(Exception e){message("The approval key is unavailable.");return;}
        EditText input=new EditText(this);input.setSingleLine(true);input.setHint("Recipient’s device request");
        new AlertDialog.Builder(this).setTitle("Approve one phone").setMessage("Verify this request with the person you want to invite. The code unlocks only their installation.")
            .setView(input).setPositiveButton("Approve phone",(d,w)->{
                String id=input.getText().toString().trim().toUpperCase(Locale.ROOT);
                if(!DeviceApproval.validRequest(id)){message("Paste the complete device request, including its prefix if shown.");return;}
                try {
                    String token=approval.issue(id);
                    new AlertDialog.Builder(this).setTitle("Phone approved").setMessage(token)
                        .setPositiveButton("Share code",(a,b)->share(token)).setNeutralButton("Copy",(a,b)->copy(token)).setNegativeButton("Done",null).show();
                }catch(IllegalStateException e){message("This recipient edition already has an approved phone.");}
                catch(Exception e){message("Could not issue the approval code.");}
            }).setNegativeButton("Cancel",null).show();
    }
    private boolean local(Uri u){return "https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPort()==-1;}
    private static String mime(String p){
        if(p.endsWith(".mjs")||p.endsWith(".js"))return "text/javascript";
        if(p.endsWith(".wasm"))return "application/wasm";
        if(p.endsWith(".webp"))return "image/webp";
        if(p.endsWith(".wav"))return "audio/wav";
        String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(p.substring(p.lastIndexOf('.')+1));
        return type==null?"application/octet-stream":type;
    }
    private WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
    private void attachPanelGestures(WebView view){
        class Hold implements View.OnTouchListener,Runnable {
            int generation;
            float downX,downY;
            boolean eligible;
            final int slop=Math.max(android.view.ViewConfiguration.get(ChamberActivity.this).getScaledTouchSlop(),
                Math.round(16*getResources().getDisplayMetrics().density));
            void cancel(){generation++;eligible=false;view.removeCallbacks(this);}
            String hit(boolean finish){
                return "window.chamberPanelContact?.("+(downX/Math.max(1,view.getWidth()))+","
                    +(downY/Math.max(1,view.getHeight()))+","+finish+")";
            }
            public void run(){if(eligible&&view.hasWindowFocus())view.evaluateJavascript(hit(true),null);}
            public boolean onTouch(View v,android.view.MotionEvent event){
                switch(event.getActionMasked()){
                    case android.view.MotionEvent.ACTION_DOWN:
                        cancel();downX=event.getX();downY=event.getY();
                        final int current=generation;
                        view.evaluateJavascript(hit(false),answer->{if(current==generation)eligible="true".equals(answer);});
                        view.postDelayed(this,2000);break;
                    case android.view.MotionEvent.ACTION_MOVE:
                        if(Math.hypot(event.getX()-downX,event.getY()-downY)>slop)cancel();
                        break;
                    case android.view.MotionEvent.ACTION_POINTER_DOWN:
                    case android.view.MotionEvent.ACTION_CANCEL:
                    case android.view.MotionEvent.ACTION_UP:cancel();break;
                    default:break;
                }
                return false;
            }
        }
        Hold hold=new Hold();view.setOnTouchListener(hold);
        view.setOnLongClickListener(v->hold.eligible);
    }
    private void openApp(){
        web=new WebView(this);attachPanelGestures(web);showContent(web);web.setBackgroundColor(Color.rgb(9,18,32));
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);
        // Installed assets already work offline. Keep the storage origin stable across APK updates.
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if(Build.VERSION.SDK_INT>=34)cardio=new CardioHealth(this,this::cardioReply);
        web.addJavascriptInterface(new NativeActions(),"ChamberNative");
        web.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView view,String url){
                super.onPageFinished(view,url);applyCutoutTop();
                destinationReady();
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                if(web==view)web=null;
                LinearLayout retry=new LinearLayout(ChamberActivity.this);
                retry.setOrientation(LinearLayout.VERTICAL);
                retry.setGravity(Gravity.CENTER);
                retry.addView(label("Training Chamber was interrupted.",18));
                retry.addView(button("Open Training Chamber again",v->prepareApp()));
                showContent(retry);
                ((android.view.ViewGroup)view.getParent()).removeView(view);
                view.destroy();
                destinationReady();
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
                Uri u=req.getUrl();if(local(u))return false;
                if(req.isForMainFrame()&&req.hasGesture()&&"https".equals(u.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                Uri u=req.getUrl();if(!req.isForMainFrame()&&("blob".equals(u.getScheme())||"data".equals(u.getScheme())))return null;
                if(!local(u)){
                    boolean friends=!req.isForMainFrame() && FRIENDS_HOST.equals(u.getHost()) && u.getPort()==-1
                        && u.getPath()!=null && u.getPath().startsWith("/v1/");
                    return "https".equals(u.getScheme()) && (friends || "world.openfoodfacts.org".equals(u.getHost()))?null:missing();
                }
                String p=u.getPath();if("/".equals(p))p="/index.html";
                if(p==null||!p.matches("/[a-zA-Z0-9_./()%-]+")||p.contains(".."))return missing();
                p=p.substring(1);
                try {
                    Map<String,String> headers=new HashMap<>();
                    headers.put("Content-Security-Policy","default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' data: blob: https://world.openfoodfacts.org https://"+FRIENDS_HOST+"; frame-src 'none'; object-src 'none'; base-uri 'none'");
                    return new WebResourceResponse(mime(p),null,200,"OK",headers,getAssets().open("www/"+p));
                }catch(IOException e){return missing();}
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams params){
                finishChooser(null);chooser=cb;
                try{
                    if(params.isCaptureEnabled()&&Arrays.stream(params.getAcceptTypes()).anyMatch(x->x.startsWith("image"))){
                        requestCapture=true;cameraPermission();
                    }else{
                        Intent i=params.createIntent();
                        if(Arrays.asList(String.join(",",params.getAcceptTypes()).split(",")).containsAll(Arrays.asList("image/*","video/*"))){
                            i.setType("*/*");i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/*","video/*"});
                        }
                        i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,PICK);
                    }
                }catch(Exception e){finishChooser(null);message("No compatible file picker or camera is available.");}
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest req){
                if(!local(req.getOrigin()) || !Arrays.asList(req.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){req.deny();return;}
                if(videoRequest!=null)videoRequest.deny();videoRequest=req;cameraPermission();
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest req){if(videoRequest==req)videoRequest=null;}
        });
        web.loadUrl(ORIGIN+"/index.html");
    }
    private void cameraPermission(){
        if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA);
        else cameraResult(true);
    }
    private Uri photoUri(){return Uri.parse("content://"+getPackageName()+".capture/photo");}
    private void cameraResult(boolean allowed){
        if(videoRequest!=null){if(allowed)videoRequest.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else videoRequest.deny();videoRequest=null;}
        if(!requestCapture)return;requestCapture=false;
        if(!allowed){finishChooser(null);return;}
        try {
            CaptureProvider.image(this).delete();Uri uri=photoUri();
            Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri("Food photo",uri));startActivityForResult(i,CAPTURE);
        }catch(Exception e){finishChooser(null);message("Camera unavailable. You can choose a photo instead.");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==HeartPicker.PERMISSIONS && heart!=null)heart.result();
        if(code==PhoneSteps.PERMISSION){
            stepPermissionOpen=false;
            if(PhoneSteps.allowed(this))stepTracking(false);
            else message("Step counting is off. Allow Physical activity in Android app permissions to start.");
        }
        if(code==26 && Build.VERSION.SDK_INT>=34 && cardio!=null)cardio.permissionResult();
        if(code==CAMERA)cameraResult(results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED);
    }
    private void finishChooser(Uri[] values){if(chooser!=null){chooser.onReceiveValue(values);chooser=null;}}
    @Override public void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(updates!=null && updates.returned(code))return;
        if(code==PICK)finishChooser(WebChromeClient.FileChooserParams.parseResult(result,data));
        if(code==CAPTURE){
            revokeUriPermission(photoUri(),Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            finishChooser(result==RESULT_OK&&CaptureProvider.image(this).length()>0?new Uri[]{photoUri()}:null);
        }
        if((code==OWNER_KEY || code==FRIENDS_KEY) && result==RESULT_OK && data!=null && personal){
            try(InputStream in=getContentResolver().openInputStream(data.getData())){approval.importOwner(in);if(code==OWNER_KEY)owner();else message("Owner key ready. Tap Enable Friends.");}
            catch(Exception e){message("Choose the owner key supplied for this build.");}
        }
        if(code==EXPORT){
            if(result==RESULT_OK && data!=null && exportFile!=null)try(InputStream in=new FileInputStream(exportFile);OutputStream out=getContentResolver().openOutputStream(data.getData())){
                byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);message("File saved");
            }catch(Exception e){message("File could not be saved.");}
            discardExport();
        }
    }
    private synchronized void discardExport(){try{if(output!=null)output.close();}catch(IOException ignored){}output=null;if(exportFile!=null)exportFile.delete();exportFile=null;}
    private class NativeActions {
        @JavascriptInterface public void pairHeart(String session){runOnUiThread(()->{if(heart==null)heart=new HeartPicker(ChamberActivity.this);heart.pick(session);});}
        @JavascriptInterface public void autoHeart(String session){runOnUiThread(()->{if(heart==null)heart=new HeartPicker(ChamberActivity.this);heart.autoConnect(session);});}
        @JavascriptInterface public String recordedHeart(String session){return HeartMonitor.snapshot(ChamberActivity.this,session);}
        @JavascriptInterface public void finishHeart(){runOnUiThread(()->{if(heart!=null)heart.close();stopService(new Intent(ChamberActivity.this,HeartMonitor.class));});}
        @JavascriptInterface public String phoneStepHistory(int days){return PhoneSteps.history(ChamberActivity.this,days);}
        @JavascriptInterface public String phoneSteps(){return PhoneSteps.snapshot(ChamberActivity.this);}
        @JavascriptInterface public void setPhoneSteps(boolean on){
            runOnUiThread(()->{
                if(on)stepTracking(true);
                else{
                    PhoneSteps.prefs(ChamberActivity.this).edit().putBoolean("wanted",false).apply();
                    PhoneSteps.stop(ChamberActivity.this);
                }
            });
        }
        @JavascriptInterface public String sleepStatus(){return Build.VERSION.SDK_INT>=34 && cardio!=null?cardio.sleepStatus():"unavailable";}
        @JavascriptInterface public String cardioStatus(){return Build.VERSION.SDK_INT>=34 && cardio!=null?cardio.status():"unavailable";}
        @JavascriptInterface public void cardioRequest(int id,String action,String record){
            runOnUiThread(()->{
                if(Build.VERSION.SDK_INT<34 || cardio==null)return;
                try{
                    switch(action){
                        case "connect": cardio.request(id);break;
                        case "sleep": cardio.sleep(id);break;
                        case "list": cardio.list(id);break;
                        case "workout": cardio.details(id,record);break;
                        case "settings": cardio.settings();break;
                    }
                }catch(RuntimeException e){
                    try{cardioReply(new org.json.JSONObject().put("id",id).put("error","Health Connect is unavailable. Open permissions and try again."));}
                    catch(org.json.JSONException ignored){}
                }
            });
        }
        @JavascriptInterface public boolean scheduleRestAlert(long remaining, String sound, float volume) {
            return WorkoutRest.schedule(ChamberActivity.this, remaining, sound, volume);
        }
        @JavascriptInterface public void cancelRestAlert() {
            stopService(new Intent(ChamberActivity.this, WorkoutRest.class));
        }
        // Only replace the playable file after the entire selected clip has arrived.
        @JavascriptInterface public boolean restClipChunk(String key, String encoded, boolean first, boolean last) {
            if (encoded.length() > 65536) return false;
            File stage = new File(getCacheDir(), "workout-rest-part");
            try {
                try (FileOutputStream stream = new FileOutputStream(stage, !first)) {
                    stream.write(android.util.Base64.decode(encoded, android.util.Base64.DEFAULT));
                }
                if (!last) return true;
                synchronized (WorkoutRest.class) {
                    if (!stage.renameTo(new File(getCacheDir(), "workout-rest-clip"))) return false;
                    WorkoutRest.clipKey = key;
                    return true;
                }
            } catch (IOException | IllegalArgumentException e) { return false; }
        }
        @JavascriptInterface public void setClubMode(boolean enabled){
            LaunchScene.preferences(ChamberActivity.this).edit().putBoolean("clubMode",enabled).apply();
        }
        @JavascriptInterface public String launchFighter(){return LaunchScene.preferences(ChamberActivity.this).getString("fighter","rotate");}
        @JavascriptInterface public boolean launchSound(){return LaunchScene.preferences(ChamberActivity.this).getBoolean("sound",true);}
        @JavascriptInterface public void setLaunchOptions(String fighter,boolean sound){
            if(LaunchScene.valid(fighter))LaunchScene.preferences(ChamberActivity.this).edit().putString("fighter",fighter).putBoolean("sound",sound).apply();
        }
        @JavascriptInterface public void interfaceReady(){runOnUiThread(()->{appInterfaceReady=true;destinationReady();enterApp();notifyFriendInvite();openCardioDestination();});}
        @JavascriptInterface public String pendingFriendInvite(){
            return getSharedPreferences("friend-inbox",MODE_PRIVATE).getString("code","");
        }
        @JavascriptInterface public void clearFriendInvite(String code){
            runOnUiThread(()->{
                android.content.SharedPreferences inbox=getSharedPreferences("friend-inbox",MODE_PRIVATE);
                if(inbox.getString("code","").equals(code))inbox.edit().remove("code").apply();
            });
        }
        @JavascriptInterface public String pasteFriendInvite(){
            ClipboardManager clipboard=(ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
            try{
                ClipData clip=clipboard.getPrimaryClip();
                return clip!=null && clip.getItemCount()>0?inviteCode(clip.getItemAt(0).getText()):"";
            }catch(SecurityException e){return "";}
        }
        @JavascriptInterface public String friendsProof(String token){
            try{return approval.friendsProof(token,personal);}catch(Exception e){return "";}
        }
        @JavascriptInterface public void friendsOwnerKey(){
            if(personal)runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),FRIENDS_KEY));
        }
        @JavascriptInterface public void shareFriendInvite(String code){
            if(code!=null && INVITE_CODE.matcher(code).matches())runOnUiThread(()->{
                String text="Train with me in Saiyan Training Chamber!\n\n"+code+
                    "\n\nOpen Friends → Add friend and paste this message, or share it to Training Chamber.";
                Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text);
                Intent chooser=Intent.createChooser(send,"Invite a friend");
                chooser.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS,new android.content.ComponentName[]{getComponentName()});
                startActivity(chooser);
            });
        }
        @JavascriptInterface public void approveDevice(){if(personal)runOnUiThread(()->owner());}
        @JavascriptInterface public boolean beginExport(String name,String mime){
            synchronized(ChamberActivity.this){
                if(exportFile!=null)return false;
                try {exportFile=File.createTempFile("backup-",".tmp",getCacheDir());output=new FileOutputStream(exportFile);
                    exportName=new File(name).getName();exportType=mime.isEmpty()?"application/octet-stream":mime;return true;
                }catch(IOException e){discardExport();return false;}
            }
        }
        @JavascriptInterface public boolean writeExport(String base64){
            synchronized(ChamberActivity.this){try{if(output==null||base64.length()>96000)return false;
                output.write(android.util.Base64.decode(base64,android.util.Base64.DEFAULT));return true;
            }catch(Exception e){discardExport();return false;}}
        }
        @JavascriptInterface public void finishExport(boolean ok){
            synchronized(ChamberActivity.this){
                if(!ok||output==null){discardExport();return;}
                try{output.close();output=null;}catch(IOException e){discardExport();return;}
            }
            runOnUiThread(()->{try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType(exportType).putExtra(Intent.EXTRA_TITLE,exportName),EXPORT);}
                catch(Exception e){discardExport();message("No document provider is available.");}});
        }
    }
    @Override public void onBackPressed(){
        if(launchScreen!=null&&!launchSequenceDone){launchScreen.finish();return;}
        if(web==null){super.onBackPressed();return;}
        web.evaluateJavascript("window.chamberBack ? chamberBack() : false",handled->{
            if(!"true".equals(handled)){if(web.canGoBack())web.goBack();else super.onBackPressed();}
        });
    }
    @Override protected void onDestroy(){if(updates!=null)updates.close();if(heart!=null)heart.close();finishChooser(null);discardExport();if(web!=null){web.removeJavascriptInterface("ChamberNative");web.destroy();}super.onDestroy();}
}
