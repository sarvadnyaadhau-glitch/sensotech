package com.sensotech.otg;
import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.hardware.usb.*;
import android.os.*;
import com.hoho.android.usbserial.driver.*;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

public class BridgeService extends Service {
 static final String START="com.sensotech.otg.START", STOP="com.sensotech.otg.STOP";
 static final String[] KEYS={"temperature","moisture","ec","ph","nitrogen","phosphorus","potassium","salinity"};
 static final String[] LABELS={"Temperature (C)","Moisture (%)","EC (uS/cm)","pH","Nitrogen (mg/kg)","Phosphorus (mg/kg)","Potassium (mg/kg)","Salinity (ppm)"};
 private static final String DB="https://sensotech-939b4-default-rtdb.firebaseio.com/sensorData.json";
 private static final String API_KEY="AIzaSyAIAuy0kaXTHwB92-fHB2lTpoanAmnAkEg";
 private static final String CHANNEL="otg_session"; private static final int NOTIF=26;
 static volatile boolean active,stopping,connected,verified,sending,canUpload;
 static volatile int vid,pid;
 static volatile String status="Plug in the soil sensor and tap Start.",output="",uploadNote="Preview only",lastUpload="";
 private final AtomicBoolean running=new AtomicBoolean();
 private final Handler main=new Handler(Looper.getMainLooper());
 private volatile Thread worker; private UsbManager usb; private PowerManager.WakeLock lock;
 private int br,id,first,n; private int[] idx; private double[] div;
 @Override public IBinder onBind(Intent i){return null;}
 @Override public void onCreate(){super.onCreate();usb=(UsbManager)getSystemService(USB_SERVICE);
  if(Build.VERSION.SDK_INT>=26){NotificationChannel channel=new NotificationChannel(CHANNEL,"SENSOTECH sensor session",NotificationManager.IMPORTANCE_LOW);getSystemService(NotificationManager.class).createNotificationChannel(channel);}
 }
 @Override public int onStartCommand(Intent i,int flags,int startId){
  if(i==null){stopSelf();return START_NOT_STICKY;}
  if(STOP.equals(i.getAction())){requestStop();return START_NOT_STICKY;}
  if(!START.equals(i.getAction())||worker!=null||active)return START_NOT_STICKY;
  UsbDevice device=i.getParcelableExtra("device");if(device==null||!usb.hasPermission(device)){status="USB permission missing. Start again.";stopSelf();return START_NOT_STICKY;}
  br=i.getIntExtra("baud",9600);id=i.getIntExtra("id",1);first=i.getIntExtra("first",0);n=i.getIntExtra("count",8);
  idx=i.getIntArrayExtra("idx");div=i.getDoubleArrayExtra("div");
  String email=i.getStringExtra("email"),pass=i.getStringExtra("pass");
  i.removeExtra("email");i.removeExtra("pass");
  if(!validConfig()){status="Invalid register settings.";stopSelf();return START_NOT_STICKY;}
  final String user=email==null?"":email,secret=pass==null?"":pass;
  vid=device.getVendorId();pid=device.getProductId();
  stopping=false;connected=false;verified=false;sending=false;canUpload=!user.isEmpty()&&!secret.isEmpty();
  output="";lastUpload="";uploadNote="Preview only";status="Starting background sensor session...";
  try{
   if(Build.VERSION.SDK_INT>=29)startForeground(NOTIF,notification(),ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE);
   else startForeground(NOTIF,notification());
  }catch(Exception e){status="Android blocked background service: "+safeMessage(e);canUpload=false;stopSelf();return START_NOT_STICKY;}
  PowerManager pm=(PowerManager)getSystemService(POWER_SERVICE);lock=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"SENSOTECH:OTGSession");lock.setReferenceCounted(false);lock.acquire();
  active=true;running.set(true);worker=new Thread(()->loop(device,user,secret),"sensotech-otg");worker.start();return START_NOT_STICKY;
 }
 private boolean validConfig(){
  if(br<1200||br>115200||id<1||id>247||first<0||n<1||n>32||first+n>65536||idx==null||div==null||idx.length!=8||div.length!=8)return false;
  Set<Integer> seen=new HashSet<>();for(int j=0;j<8;j++)if(idx[j]<0||idx[j]>=n||!seen.add(idx[j])||Double.isNaN(div[j])||Double.isInfinite(div[j])||div[j]<=0)return false;return true;
 }
 private void requestStop(){stopping=true;running.set(false);sending=false;verified=false;status="Stopping...";
  Thread t=worker;if(t!=null)t.interrupt();else{active=false;stopping=false;stopSelf();}
 }
 private Notification notification(){
  Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
  PendingIntent pi=PendingIntent.getActivity(this,0,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,BridgeService.class).setAction(STOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
  return b.setSmallIcon(android.R.drawable.stat_sys_data_usb).setContentTitle("SENSOTECH OTG V2").setContentText(status+" | "+uploadNote).setStyle(new Notification.BigTextStyle().bigText(status+"\n"+uploadNote+(lastUpload.isEmpty()?"":"\n"+lastUpload))).setContentIntent(pi).setOngoing(true).setOnlyAlertOnce(true).addAction(android.R.drawable.ic_media_pause,"Stop sensor",stop).build();
 }
 private void notifyState(){if(active&&!stopping){try{getSystemService(NotificationManager.class).notify(NOTIF,notification());}catch(Exception ignored){}}}
 private void pause(long ms)throws InterruptedException{if(running.get())Thread.sleep(ms);}
 private UsbDevice matchingDevice(UsbDevice previous){
  List<UsbSerialDriver> drivers=UsbSerialProber.getDefaultProber().findAllDrivers(usb);
  UsbDevice found=null;for(UsbSerialDriver d:drivers){UsbDevice x=d.getDevice();if(x.equals(previous))return x;if(x.getVendorId()==vid&&x.getProductId()==pid){if(found!=null)return null;found=x;}}
  return found;
 }
 private void loop(UsbDevice original,String user,String pass){
  String token=null;long expiry=0;UsbDevice previous=original;boolean afterLoss=false;
  try{
   while(running.get()){
    UsbDevice device=matchingDevice(previous);
    if(device==null||!usb.hasPermission(device)){
     connected=false;sending=false;verified=false;afterLoss=true;uploadNote="Upload paused; reverify after reconnect";
     status=device==null?"Sensor unplugged; waiting for same USB model.":"USB permission needed. Reopen app and tap Grant USB.";
     notifyState();pause(3000);continue;
    }
    if(!device.equals(previous)||afterLoss){sending=false;verified=false;uploadNote="Reconnected: verify readings and enable upload again";}
    previous=device;UsbDeviceConnection conn=null;UsbSerialPort p=null;
    try{
     UsbSerialDriver d=UsbSerialProber.getDefaultProber().probeDevice(device);if(d==null)throw new IOException("Unsupported USB bridge");
     conn=usb.openDevice(device);if(conn==null)throw new IOException("Cannot open USB device");
     p=d.getPorts().get(0);p.open(conn);p.setParameters(br,8,UsbSerialPort.STOPBITS_1,UsbSerialPort.PARITY_NONE);
     connected=true;afterLoss=false;status="USB connected; reading sensor.";notifyState();int failures=0;
     while(running.get()){
      try{
       byte[] frame=readFrame(p,id,first,n);long measured=System.currentTimeMillis();int[] regs=new int[n];
       for(int j=0;j<n;j++)regs[j]=((frame[3+2*j]&255)<<8)|(frame[4+2*j]&255);
       JSONObject data=new JSONObject();StringBuilder preview=new StringBuilder("CRC OK | "+br+" baud\nRaw registers: "+Arrays.toString(regs)+"\nFrame: "+hex(frame)+"\n\n");
       double[] vals=new double[8];for(int j=0;j<8;j++){int raw=regs[idx[j]];if(j==0)raw=(short)raw;vals[j]=raw/div[j];data.put(KEYS[j],vals[j]);preview.append(LABELS[j]).append(": ").append(vals[j]).append('\n');}
       boolean plausible=vals[0]>=-40&&vals[0]<=100&&vals[1]>=0&&vals[1]<=100&&vals[3]>=0&&vals[3]<=14;
       if(!plausible)preview.append("\nInvalid range; upload blocked.");
       output=preview.toString();status=plausible?"USB connected | CRC OK":"USB connected | invalid range";failures=0;
       if(sending&&verified&&plausible&&running.get()){
        try{
         if(token==null||System.currentTimeMillis()>=expiry){
          JSONObject cred=new JSONObject().put("email",user).put("password",pass).put("returnSecureToken",true);
          JSONObject auth=request("POST","https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+API_KEY,cred);
          token=auth.getString("idToken");expiry=System.currentTimeMillis()+Math.max(1,auth.optLong("expiresIn",3600)-120)*1000;
         }
         data.put("farmId","mauli").put("source","android-otg").put("updatedAt",measured);
         if(sending&&verified&&running.get()){request("PATCH",DB+"?auth="+URLEncoder.encode(token,"UTF-8"),data);lastUpload="Last upload: "+new Date(measured);uploadNote="Firebase upload OK";}
        }catch(HttpError ex){token=null;expiry=0;if(ex.code==400||ex.code==401||ex.code==403){sending=false;uploadNote="Upload paused: HTTP "+ex.code+". Check device credentials and rules.";}else uploadNote="Upload retrying: HTTP "+ex.code;}
        catch(Exception ex){uploadNote="Upload retrying: "+safeMessage(ex);}
       }else if(sending&&!plausible)uploadNote="Upload blocked: invalid range";
      }catch(IOException ex){failures++;status="Read error: "+safeMessage(ex);output="No current valid reading. Last upload shown separately.";if(failures>=3||!usb.hasPermission(device))throw ex;}
      notifyState();pause(5000);
     }
    }catch(InterruptedException ex){throw ex;}
    catch(Exception ex){connected=false;sending=false;verified=false;afterLoss=true;status="USB retry: "+safeMessage(ex);uploadNote="Upload paused; reverify after reconnect";notifyState();}
    finally{if(p!=null)try{p.close();}catch(Exception ignored){}if(conn!=null)conn.close();}
    pause(3000);
   }
  }catch(InterruptedException ignored){}
  catch(Exception ex){status="Session ended: "+safeMessage(ex);}
  finally{
   running.set(false);connected=false;verified=false;sending=false;canUpload=false;
   main.post(()->{worker=null;releaseLock();stopForeground(true);if(stopping)status="Sensor session stopped.";stopping=false;active=false;stopSelf();});
  }
 }
 private void releaseLock(){if(lock!=null&&lock.isHeld())lock.release();lock=null;}
 @Override public void onDestroy(){running.set(false);sending=false;verified=false;connected=false;canUpload=false;Thread t=worker;if(t!=null)t.interrupt();releaseLock();active=false;stopping=false;super.onDestroy();}
 static class HttpError extends IOException {final int code;HttpError(int code){super("HTTP "+code);this.code=code;}}
 private static byte[] readFrame(UsbSerialPort p,int id,int first,int n)throws IOException{
  byte[] req={(byte)id,3,(byte)(first>>8),(byte)first,(byte)(n>>8),(byte)n,0,0};int c=crc(req,6);req[6]=(byte)c;req[7]=(byte)(c>>8);
  byte[] chunk=new byte[128];for(int k=0;k<4;k++){if(p.read(chunk,20)==0)break;}
  p.write(req,1000);ByteArrayOutputStream buffer=new ByteArrayOutputStream();long end=SystemClock.elapsedRealtime()+2500;
  while(SystemClock.elapsedRealtime()<end){
   int got=p.read(chunk,200);if(got>0)buffer.write(chunk,0,got);byte[] b=buffer.toByteArray();
   if(b.length>256)throw new IOException("Unexpected long response");
   if(b.length>=5){
    if((b[0]&255)!=id)throw new IOException("Wrong slave ID");int fn=b[1]&255;
    if(fn==0x83){if(crc(b,3)==((b[3]&255)|((b[4]&255)<<8)))throw new IOException("Modbus exception "+(b[2]&255));throw new IOException("Invalid exception CRC");}
    if(fn!=3||(b[2]&255)!=2*n)throw new IOException("Unexpected function/byte count");
    int len=5+2*n;if(b.length>=len){if(b.length!=len||crc(b,len-2)!=((b[len-2]&255)|((b[len-1]&255)<<8)))throw new IOException("CRC or frame length mismatch");return b;}
   }
  }throw new IOException("No complete response");
 }
 static int crc(byte[] a,int n){int c=0xFFFF;for(int i=0;i<n;i++){c^=a[i]&255;for(int j=0;j<8;j++)c=(c&1)!=0?(c>>>1)^0xA001:c>>>1;}return c&0xFFFF;}
 static String hex(byte[] a){StringBuilder b=new StringBuilder();for(byte x:a)b.append(String.format(Locale.US,"%02X ",x&255));return b.toString();}
 static String safeMessage(Exception e){String s=e.getMessage();if(s==null||s.contains("https://")||s.contains("auth="))return e.getClass().getSimpleName();return s;}
 static JSONObject request(String method,String address,JSONObject body)throws Exception{
  HttpURLConnection h=(HttpURLConnection)new URL(address).openConnection();
  try{
   h.setRequestMethod(method);h.setConnectTimeout(10000);h.setReadTimeout(10000);h.setInstanceFollowRedirects(false);h.setDoOutput(true);h.setRequestProperty("Content-Type","application/json; charset=UTF-8");
   try(OutputStream o=h.getOutputStream()){o.write(body.toString().getBytes(StandardCharsets.UTF_8));}
   int code=h.getResponseCode();if(code<200||code>=300)throw new HttpError(code);
   try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[4096];int len;while((len=in.read(b))!=-1)out.write(b,0,len);return new JSONObject(out.toString("UTF-8"));}
  }finally{h.disconnect();}
 }

}
