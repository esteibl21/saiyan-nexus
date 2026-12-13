package com.trainingchamber.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetFileDescriptor;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.SurfaceTexture;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import android.view.Gravity;
import android.view.Surface;
import android.view.TextureView;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import java.io.IOException;
import java.io.InputStream;

/** Plays a bundled, synchronized transformation while the app opens underneath. */
final class LaunchScene extends FrameLayout {
    private static final String[] FIGHTERS={"goku","vegeta","gohan","trunks"};
    private final Runnable onDone;
    private final String path;
    private final ImageView poster;
    private final boolean sound;
    private final boolean frameTrunks;
    private MediaPlayer player;
    private Surface surface;
    private AudioFocusRequest focus;
    private boolean finished;
    private final Runnable timeout=this::finish;

    static SharedPreferences preferences(Context context){
        return context.getSharedPreferences("launch-scene",Context.MODE_PRIVATE);
    }
    static boolean valid(String id){
        return "rotate".equals(id)||java.util.Arrays.asList(FIGHTERS).contains(id);
    }
    LaunchScene(Context context,Runnable onDone) {
        super(context);
        this.onDone=onDone;
        SharedPreferences prefs=preferences(context);
        String fighter=prefs.getString("fighter","rotate");
        if("rotate".equals(fighter)||!valid(fighter)){
            int next=Math.floorMod(prefs.getInt("next",0),FIGHTERS.length);
            fighter=FIGHTERS[next];
            prefs.edit().putInt("next",(next+1)%FIGHTERS.length).apply();
        }
        frameTrunks="trunks".equals(fighter);
        path="www/motion-art/launch-"+fighter;
        sound=prefs.getBoolean("sound",true);
        setBackgroundColor(Color.BLACK);
        setClickable(true);
        setContentDescription("Opening Training Chamber");
        LayoutParams bounds=new LayoutParams(LayoutParams.MATCH_PARENT,LayoutParams.MATCH_PARENT);
        boolean animate=ValueAnimator.areAnimatorsEnabled();
        poster=new ImageView(context);
        poster.setScaleType(frameTrunks ? ImageView.ScaleType.MATRIX : ImageView.ScaleType.CENTER_CROP);
        if(frameTrunks){
            poster.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->framePoster(r-l,b-t));
        }
        try(InputStream in=context.getAssets().open(path+(animate?"-start.webp":".webp"))){
            poster.setImageBitmap(BitmapFactory.decodeStream(in));
        }catch(IOException ignored){poster.setImageResource(context.getApplicationInfo().icon);}
        addView(poster,bounds);
        if(!animate){post(this::finish);return;}
        TextureView movie=new TextureView(context);
        addView(movie,0,bounds);
        Button skip=new Button(context);
        skip.setText("Skip");skip.setAllCaps(false);skip.setTextColor(Color.WHITE);
        skip.setBackgroundColor(0xAA171717);
        LayoutParams action=new LayoutParams(dp(84),dp(48),Gravity.END|Gravity.BOTTOM);
        action.bottomMargin=dp(24);action.setMarginEnd(dp(16));addView(skip,action);
        skip.setOnClickListener(v->finish());
        movie.setSurfaceTextureListener(new TextureView.SurfaceTextureListener(){
            public void onSurfaceTextureAvailable(SurfaceTexture texture,int w,int h){fillScreen(movie,w,h);start(texture);}
            public void onSurfaceTextureSizeChanged(SurfaceTexture texture,int w,int h){fillScreen(movie,w,h);}
            public void onSurfaceTextureUpdated(SurfaceTexture texture){}
            public boolean onSurfaceTextureDestroyed(SurfaceTexture texture){finish();return true;}
        });
        postDelayed(timeout,14500);
    }
    // The bright aura and sword stay inside the central 864 pixels of the 3840 × 1600 master.
    private float trunksHeight(int width,int height){
        float availableHeight=width<height?Math.max(1,height-dp(72)):height;
        return Math.min(availableHeight,width*1600f/864f);
    }
    private void framePoster(int width,int height){
        if(width<=0||height<=0||poster.getDrawable()==null)return;
        int sourceWidth=poster.getDrawable().getIntrinsicWidth(),sourceHeight=poster.getDrawable().getIntrinsicHeight();
        if(sourceWidth<=0||sourceHeight<=0)return;
        float imageHeight=trunksHeight(width,height),scale=imageHeight/sourceHeight;
        Matrix matrix=new Matrix();
        matrix.setScale(scale,scale);
        matrix.postTranslate((width-sourceWidth*scale)/2f,(height-imageHeight)/2f);
        poster.setImageMatrix(matrix);
    }
    private void fillScreen(TextureView movie,int width,int height){
        if(width==0||height==0)return;
        // Center-crop only the peripheral aura. Both orientations share one uninterrupted soundtrack.
        float ratio=(3840f/1600f)*height/width;
        Matrix transform=new Matrix();
        if(frameTrunks){
            float imageHeight=trunksHeight(width,height);
            transform.setScale(2.4f*imageHeight/width,imageHeight/height,width/2f,height/2f);
        }else{
            transform.setScale(Math.max(1,ratio),Math.max(1,1/ratio),width/2f,height/2f);
        }
        movie.setTransform(transform);
    }
    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private static final String[] MOVIES={".mp4","-hd.mp4","-lite.mp4"};
    private int preferredMovie(){
        int tier=2;
        for(MediaCodecInfo codec:new MediaCodecList(MediaCodecList.REGULAR_CODECS).getCodecInfos()){
            if(codec.isEncoder()||!codec.isHardwareAccelerated())continue;
            for(String type:codec.getSupportedTypes())if("video/avc".equalsIgnoreCase(type)){
                try{
                    MediaCodecInfo.VideoCapabilities video=codec.getCapabilitiesForType(type).getVideoCapabilities();
                    if(Math.max(getWidth(),getHeight())>1080 && video.areSizeAndRateSupported(3840,1600,60))return 0;
                    if(video.areSizeAndRateSupported(1920,800,60))tier=1;
                }catch(IllegalArgumentException ignored){}
            }
        }
        return tier;
    }
    private void start(SurfaceTexture texture){
        if(finished)return;
        surface=new Surface(texture);
        startPlayer(preferredMovie());
    }
    private void startPlayer(int tier){
        if(finished)return;
        AudioAttributes attributes=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_MOVIE).build();
        try(AssetFileDescriptor fd=getContext().getAssets().openFd(path+MOVIES[tier])){
            if(android.os.Build.VERSION.SDK_INT>=30){
                surface.setFrameRate(tier==2?30f:60f,Surface.FRAME_RATE_COMPATIBILITY_FIXED_SOURCE);
            }
            player=new MediaPlayer();
            player.setSurface(surface);
            player.setAudioAttributes(attributes);
            player.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());
            player.setOnInfoListener((p,code,extra)->{
                if(code==MediaPlayer.MEDIA_INFO_VIDEO_RENDERING_START)poster.setVisibility(View.INVISIBLE);
                return false;
            });
            player.setOnCompletionListener(p->finish());
            player.setOnErrorListener((p,a,b)->{if(p==player)retryOrFinish(tier);return true;});
            player.setOnPreparedListener(p->{
                if(finished)return;
                boolean audible=false;
                if(sound){
                    AudioManager manager=getContext().getSystemService(AudioManager.class);
                    focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                        .setAudioAttributes(attributes).setOnAudioFocusChangeListener(change->{
                            if(change<0&&player!=null)player.setVolume(0,0);
                        }).build();
                    audible=manager.requestAudioFocus(focus)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
                }
                p.setVolume(audible?1:0,audible?1:0);
                removeCallbacks(timeout);postDelayed(timeout,Math.max(14500,p.getDuration()+5000));
                p.start();
            });
            player.prepareAsync();
        }catch(IOException|RuntimeException error){retryOrFinish(tier);}
    }
    private void releasePlayer(){
        if(player!=null){player.release();player=null;}
        if(focus!=null){getContext().getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);focus=null;}
    }
    private void retryOrFinish(int tier){
        if(tier+1>=MOVIES.length||finished){finish();return;}
        releasePlayer();
        poster.setVisibility(View.VISIBLE);
        startPlayer(tier+1);
    }
    void finish(){
        if(finished)return;
        finished=true;
        removeCallbacks(timeout);
        releasePlayer();
        if(surface!=null){surface.release();surface=null;}
        poster.setVisibility(View.VISIBLE);
        onDone.run();
    }
}
