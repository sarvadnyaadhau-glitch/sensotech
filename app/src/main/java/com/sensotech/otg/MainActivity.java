package com.sensotech.otg;
import android.app.*;
import android.content.*;
import android.hardware.usb.*;
import android.os.*;
import android.text.InputType;
import android.view.WindowManager;
import android.widget.*;
import com.hoho.android.usbserial.driver.*;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends Activity {
 private static final String PERMISSION="com.sensotech.otg.USB_PERMISSION";
 private static final String DB="https://sensotech-939b4-default-rtdb.firebaseio.com/sensorData.json";
 private static final String API_KEY="AIzaSyAIAuy0kaXTHwB92-fHB2lTpoanAmnAkEg";
 private static final String[] KEYS={"temperature","moisture","ec","ph","nitrogen","phosphorus","potassium","salinity"};
 private static final String[] LABELS={"Temperature (C)","Moisture (%)","EC (uS/cm)","pH","Nitrogen (mg/kg)","Phosphorus (mg/kg)","Potassium (mg/kg)","Salinity (ppm)"};
 private UsbManager usb; private TextView status, output;
 private EditText baud,slave,base,count,email,password;
 private final EditText[] map=new EditText[8]; private CheckBox verified;
 private Button start,stop,upload;
 private final AtomicBoolean running=new AtomicBoolean(false);
 private volatile boolean sending=false; private volatile Thread worker; private UsbDevice selected;
 private final BroadcastReceiver receiver=new BroadcastReceiver(){
  @Override public void onReceive(Context c,Intent i){
   if(PERMISSION.equals(i.getAction())){
    if(selected!=null&&usb.hasPermission(selected))launch(selected);else show("USB permission denied. Tap Start again.");
   }else if(UsbManager.ACTION_USB_DEVICE_DETACHED.equals(i.getAction())){
    UsbDevice d=i.getParcelableExtra(UsbManager.EXTRA_DEVICE);
    if(selected!=null&&selected.equals(d)){halt();show("Sensor disconnected.");}
   }
  }
 };
 @Override public void onCreate(Bundle b){
  super.onCreate(b);usb=(UsbManager)getSystemService(USB_SERVICE);
  IntentFilter f=new IntentFilter(PERMISSION);f.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED);
  if(Build.VERSION.SDK_INT>=33)registerReceiver(receiver,f,Context.RECEIVER_NOT_EXPORTED);else registerReceiver(receiver,f);
  ScrollView scroll=new ScrollView(this);LinearLayout root=new LinearLayout(this);
  root.setOrientation(LinearLayout.VERTICAL);root.setPadding(28,48,28,48);scroll.addView(root);setContentView(scroll);
  TextView title=new TextView(this);title.setText("SENSOTECH | OTG Bridge\nMauli farm - test mode");title.setTextSize(23);root.addView(title);
  status=new TextView(this);status.setText("Enable OTG and plug in soil sensor. Close vendor app.");root.addView(status);
  baud=field(root,"Baud (9600 or 4800)","9600",false);slave=field(root,"Modbus slave ID","1",false);
  base=field(root,"First holding register (decimal)","0",false);count=field(root,"Register count (1-32)","8",false);
  TextView hint=new TextView(this);hint.setText("Provisional map. Each field: register offset, divisor. Verify all eight readings and units against vendor app/manual before upload.");root.addView(hint);
  String[] defaults={"0,10","1,10","2,1","3,100","4,1","5,1","6,1","7,1"};
  for(int i=0;i<8;i++)map[i]=field(root,LABELS[i],defaults[i],false);
  email=field(root,"Authorized Firebase device email (not Clerk)","",false);
  email.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
  password=field(root,"Firebase device password","",true);
  start=button(root,"1. Start USB preview");stop=button(root,"Stop");stop.setEnabled(false);
  verified=new CheckBox(this);verified.setText("All eight fields, scales and units verified; authorized to update Mauli farm.");root.addView(verified);
  upload=button(root,"2. Enable / disable live upload");upload.setEnabled(false);
  output=new TextView(this);output.setTextIsSelectable(true);output.setTextSize(15);root.addView(output);
  start.setOnClickListener(v->connect());stop.setOnClickListener(v->halt());
  upload.setOnClickListener(v->{
   if(sending){sending=false;show("Upload disabled. Preview continues.");return;}
   if(!verified.isChecked()){show("Verify register map first.");return;}
   if(email.getText().toString().trim().isEmpty()||password.length()==0){show("Enter authorized Firebase credentials before starting preview.");return;}
   sending=true;show("Upload enabled; awaiting valid reading and authentication.");
  });
  verified.setOnCheckedChangeListener((v,c)->{if(!c)sending=false;});
 }
 private EditText field(LinearLayout r,String label,String val,boolean secret){
  TextView t=new TextView(this);t.setText(label);r.addView(t);EditText e=new EditText(this);e.setSingleLine(true);e.setText(val);
  if(secret)e.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);r.addView(e);return e;
 }
 private Button button(LinearLayout r,String s){Button b=new Button(this);b.setText(s);r.addView(b);return b;}
 private void show(String s){runOnUiThread(()->status.setText(s));}
 private void connect(){
  if(running.get()||worker!=null)return;
  List<UsbSerialDriver> drivers=UsbSerialProber.getDefaultProber().findAllDrivers(usb);
  if(drivers.size()!=1){show(drivers.isEmpty()?"No supported USB device. Check OTG/power.":"Connect only the soil sensor.");return;}
  selected=drivers.get(0).getDevice();
  if(usb.hasPermission(selected)){launch(selected);return;}
  PendingIntent pi=PendingIntent.getBroadcast(this,0,new Intent(PERMISSION).setPackage(getPackageName()),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  usb.requestPermission(selected,pi);
 }
 private void launch(UsbDevice device){
  if(running.get()||worker!=null)return;
  final int br,id,first,n;final int[] idx=new int[8];final double[] div=new double[8];
  try{
   br=Integer.parseInt(baud.getText().toString().trim());id=Integer.parseInt(slave.getText().toString().trim());first=Integer.parseInt(base.getText().toString().trim());n=Integer.parseInt(count.getText().toString().trim());
   if(br<1200||br>115200||id<1||id>247||first<0||n<1||n>32||first+n>65536)throw new Exception();
   Set<Integer> used=new HashSet<>();
   for(int i=0;i<8;i++){String[] a=map[i].getText().toString().split(",");idx[i]=Integer.parseInt(a[0].trim());div[i]=Double.parseDouble(a[1].trim());if(idx[i]<0||idx[i]>=n||!used.add(idx[i])||Double.isNaN(div[i])||Double.isInfinite(div[i])||div[i]<=0)throw new Exception();}
  }catch(Exception e){show("Invalid settings or register mapping.");return;}
  final String user=email.getText().toString().trim(),pass=password.getText().toString();
  sending=false;verified.setChecked(false);running.set(true);setFields(false);start.setEnabled(false);stop.setEnabled(true);upload.setEnabled(true);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  worker=new Thread(()->loop(device,br,id,first,n,idx,div,user,pass),"otg-reader");worker.start();
 }
 private void setFields(boolean b){baud.setEnabled(b);slave.setEnabled(b);base.setEnabled(b);count.setEnabled(b);email.setEnabled(b);password.setEnabled(b);for(EditText e:map)e.setEnabled(b);}
 private void halt(){running.set(false);sending=false;Thread t=worker;if(t!=null)t.interrupt();}
 private void loop(UsbDevice device,int br,int id,int first,int n,int[] idx,double[] div,String user,String pass){
  UsbDeviceConnection conn=null;UsbSerialPort p=null;String token=null;long expiry=0;
  try{
   UsbSerialDriver d=UsbSerialProber.getDefaultProber().probeDevice(device);if(d==null)throw new IOException("Unsupported USB bridge");
   conn=usb.openDevice(device);if(conn==null)throw new IOException("Cannot open USB device");
   p=d.getPorts().get(0);p.open(conn);p.setParameters(br,8,UsbSerialPort.STOPBITS_1,UsbSerialPort.PARITY_NONE);show("USB connected. Preview only.");
   while(running.get()){
    try{
     byte[] frame=readFrame(p,id,first,n);long measured=System.currentTimeMillis();int[] regs=new int[n];
     for(int j=0;j<n;j++)regs[j]=((frame[3+2*j]&255)<<8)|(frame[4+2*j]&255);
     JSONObject data=new JSONObject();StringBuilder preview=new StringBuilder("CRC OK | "+br+" baud\nRaw registers: "+Arrays.toString(regs)+"\nFrame: "+hex(frame)+"\n\n");
     double[] vals=new double[8];for(int j=0;j<8;j++){int raw=regs[idx[j]];if(j==0)raw=(short)raw;vals[j]=raw/div[j];data.put(KEYS[j],vals[j]);preview.append(LABELS[j]).append(": ").append(vals[j]).append('\n');}
     boolean plausible=vals[0]>=-40&&vals[0]<=100&&vals[1]>=0&&vals[1]<=100&&vals[3]>=0&&vals[3]<=14;
     if(!plausible)preview.append("\nInvalid range; upload blocked.");
     String text=preview.toString();runOnUiThread(()->output.setText(text));
     if(sending&&plausible&&running.get()){
      try{
       if(token==null||System.currentTimeMillis()>=expiry){
        JSONObject cred=new JSONObject().put("email",user).put("password",pass).put("returnSecureToken",true);
        JSONObject auth=request("POST","https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+API_KEY,cred);
        token=auth.getString("idToken");expiry=System.currentTimeMillis()+Math.max(1,auth.optLong("expiresIn",3600)-120)*1000;
       }
       data.put("farmId","mauli").put("source","android-otg").put("updatedAt",measured);
       if(sending&&running.get()){request("PATCH",DB+"?auth="+URLEncoder.encode(token,"UTF-8"),data);show("Uploaded to SENSOTECH | "+new Date(measured));}
      }catch(Exception ex){token=null;expiry=0;sending=false;show("Upload stopped: "+safeMessage(ex)+". Check Firebase account/rules.");}
     }else show(plausible?"Valid CRC response | Preview only":"Preview: invalid range");
    }catch(IOException ex){if(running.get())show("Read failed: "+safeMessage(ex)+". Check baud/ID/registers/OTG.");}
    if(running.get())Thread.sleep(5000);
   }
  }catch(Exception e){if(running.get())show("Stopped: "+safeMessage(e));}
  finally{
   running.set(false);sending=false;if(p!=null)try{p.close();}catch(Exception ignored){}if(conn!=null)conn.close();worker=null;
   runOnUiThread(()->{setFields(true);start.setEnabled(true);stop.setEnabled(false);upload.setEnabled(false);verified.setChecked(false);getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);});
  }
 }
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
   int code=h.getResponseCode();if(code<200||code>=300)throw new IOException("HTTP "+code);
   try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[4096];int len;while((len=in.read(b))!=-1)out.write(b,0,len);return new JSONObject(out.toString("UTF-8"));}
  }finally{h.disconnect();}
 }
 @Override protected void onStop(){super.onStop();halt();}
 @Override protected void onDestroy(){halt();unregisterReceiver(receiver);super.onDestroy();}
}
